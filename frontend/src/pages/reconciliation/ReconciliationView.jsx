import React, { useState, useEffect } from 'react';
import { fetchResults } from '../../services/reconciliation';
import DetailsDrawer from '../../components/modals/DetailsDrawer';
import { Search, ArrowUpDown, Download, ArrowLeft, Filter, AlertCircle, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const ReconciliationView = ({ type }) => {
  const navigate = useNavigate();
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTxn, setSelectedTxn] = useState(null);

  // Filters & State
  const [search, setSearch] = useState('');
  const [bankFilter, setBankFilter] = useState('ALL');
  const [investigationFilter, setInvestigationFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('txnId');
  const [sortOrder, setSortOrder] = useState('asc'); // 'asc' or 'desc'
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  const loadResults = async () => {
    setIsLoading(true);
    try {
      const data = await fetchResults();
      setResults(data || []);
    } catch (e) {
      console.error('Failed to load reconciliation lists', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadResults();
    setCurrentPage(1); // Reset page on category type change
  }, [type]);

  // Load remarks metadata from local storage
  const getLocalRemarks = () => {
    return JSON.parse(localStorage.getItem('baywatch_remarks') || '{}');
  };

  // Filter Logic
  const filteredResults = results
    .filter(r => r.reconciliationStatus === type)
    .filter(r => {
      // Search txnId
      if (!search.trim()) return true;
      return r.txnId.toLowerCase().includes(search.toLowerCase().trim());
    })
    .filter(r => {
      // Bank filter
      if (bankFilter === 'ALL' || bankFilter === 'AllBanks' || bankFilter === 'ALL_BANKS' || bankFilter === 'All_Banks') return true;
      return r.sourceSystem === bankFilter;
    })
    .filter(r => {
      // Local Investigation status filter
      if (investigationFilter === 'ALL') return true;
      const remarks = getLocalRemarks();
      const status = remarks[r.txnId]?.status || 'PENDING';
      return status === investigationFilter;
    });

  // Sort Logic
  const sortedResults = [...filteredResults].sort((a, b) => {
    let valA = a[sortBy];
    let valB = b[sortBy];

    // Handle BigDecimals / Numbers
    if (sortBy === 'bankAmount') {
      valA = Number(valA || 0);
      valB = Number(valB || 0);
    }

    if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
    if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  // Pagination Logic
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = sortedResults.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(sortedResults.length / itemsPerPage);

  const toggleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setCurrentPage(1);
  };

  // CSV Exporter (Client side)
  const handleExportCSV = () => {
    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += 'Transaction ID,Source System,Bank Status,Gateway Status,Bank Amount,Status\n';
    
    sortedResults.forEach(r => {
      csvContent += `${r.txnId},${r.sourceSystem},${r.bankStatus},${r.gatewayStatus || 'MISSING'},${r.bankAmount},${r.reconciliationStatus}\n`;
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `reconciliation_${type.toLowerCase()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Excel Exporter (TSV client side)
  const handleExportExcel = () => {
    let tsvContent = 'data:application/vnd.ms-excel;charset=utf-8,';
    tsvContent += 'Transaction ID\tSource System\tBank Status\tGateway Status\tBank Amount\tStatus\n';
    
    sortedResults.forEach(r => {
      tsvContent += `${r.txnId}\t${r.sourceSystem}\t${r.bankStatus}\t${r.gatewayStatus || 'MISSING'}\t${r.bankAmount}\t${r.reconciliationStatus}\n`;
    });

    const encodedUri = encodeURI(tsvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `reconciliation_${type.toLowerCase()}.xls`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getPageHeader = () => {
    switch (type) {
      case 'MATCHED': return 'Matched Transactions Logs';
      case 'AMOUNT_MISMATCH': return 'Amount Mismatch Review';
      case 'STATUS_MISMATCH': return 'Status Mismatch Review';
      case 'MISSING_IN_GATEWAY': return 'Missing in Gateway Reports';
      default: return 'Reconciliation Details';
    }
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'RESOLVED': return 'status-success';
      case 'UNDER_INVESTIGATION': return 'status-warning';
      default: return 'status-failed';
    }
  };

  const localRemarks = getLocalRemarks();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <button className="secondary" onClick={() => navigate('/dashboard')} style={{ padding: '0.5rem', borderRadius: '50%' }}>
            <ArrowLeft size={16} />
          </button>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, fontFamily: 'var(--font-primary)' }}>{getPageHeader()}</h1>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="secondary" onClick={loadResults} title="Reload Data">
            <RefreshCw size={16} />
          </button>
          <button onClick={handleExportCSV} className="secondary">
            <Download size={16} /> CSV
          </button>
          <button onClick={handleExportExcel} className="secondary">
            <Download size={16} /> Excel
          </button>
        </div>
      </div>

      {/* Filters Form Panel */}
      <div className="glass-panel" style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', padding: '1rem' }}>
        {/* Search */}
        <div style={{ position: 'relative', flexGrow: 1, minWidth: '240px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-tertiary)' }} />
          <input 
            type="text" 
            placeholder="Search transaction ID..." 
            value={search}
            onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
            style={{ paddingLeft: '2.5rem' }}
          />
        </div>

        {/* Bank System Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '180px' }}>
          <Filter size={14} color="var(--text-tertiary)" />
          <select value={bankFilter} onChange={(e) => { setBankFilter(e.target.value); setCurrentPage(1); }} style={{ padding: '0.6rem' }}>
            <option value="ALL">All Source Banks</option>
            <option value="HDFC">HDFC</option>
            <option value="ICICI">ICICI</option>
            <option value="SBI">SBI</option>
            <option value="AXIS">AXIS</option>
          </select>
        </div>

        {/* Review Remarks status Filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '180px' }}>
          <Filter size={14} color="var(--text-tertiary)" />
          <select value={investigationFilter} onChange={(e) => { setInvestigationFilter(e.target.value); setCurrentPage(1); }} style={{ padding: '0.6rem' }}>
            <option value="ALL">All Review Statuses</option>
            <option value="PENDING">Pending Review</option>
            <option value="UNDER_INVESTIGATION">Under Review</option>
            <option value="RESOLVED">Resolved</option>
          </select>
        </div>
      </div>

      {/* Data List Panel */}
      <div className="glass-panel" style={{ padding: 0, overflow: 'hidden' }}>
        {isLoading ? (
          <div style={{ padding: '4rem', textAlign: 'center' }}>
            <div className="skeleton" style={{ width: '80px', height: '80px', borderRadius: '50%', margin: '0 auto 1.5rem' }} />
            <div className="skeleton" style={{ width: '200px', height: '20px', margin: '0 auto 0.5rem' }} />
            <div className="skeleton" style={{ width: '150px', height: '14px', margin: '0 auto' }} />
          </div>
        ) : sortedResults.length === 0 ? (
          <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
            <AlertCircle size={48} style={{ margin: '0 auto 1rem', color: 'var(--text-tertiary)' }} />
            <h3>No Records Found</h3>
            <p style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>No results match the specified criteria or parameters.</p>
          </div>
        ) : (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th onClick={() => toggleSort('txnId')} style={{ cursor: 'pointer' }}>
                      Txn ID <ArrowUpDown size={12} style={{ marginLeft: '4px' }} />
                    </th>
                    <th onClick={() => toggleSort('sourceSystem')} style={{ cursor: 'pointer' }}>
                      Source <ArrowUpDown size={12} style={{ marginLeft: '4px' }} />
                    </th>
                    <th onClick={() => toggleSort('bankAmount')} style={{ cursor: 'pointer' }}>
                      Bank Amount <ArrowUpDown size={12} style={{ marginLeft: '4px' }} />
                    </th>
                    <th>Gateway Status</th>
                    <th>Investigation State</th>
                    <th>Reconciliation Status</th>
                  </tr>
                </thead>
                <tbody>
                  {currentItems.map((r, i) => {
                    const status = localRemarks[r.txnId]?.status || 'PENDING';
                    return (
                      <tr key={i} onClick={() => setSelectedTxn(r)} style={{ cursor: 'pointer' }}>
                        <td style={{ fontWeight: 600 }}>{r.txnId}</td>
                        <td>{r.sourceSystem}</td>
                        <td>${r.bankAmount}</td>
                        <td>
                          <span className={`status-badge ${r.gatewayStatus ? 'status-success' : 'status-failed'}`}>
                            {r.gatewayStatus || 'MISSING'}
                          </span>
                        </td>
                        <td>
                          <span className={`status-badge ${getStatusBadgeClass(status)}`}>
                            {status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td>
                          <span className="status-badge" style={{ background: 'var(--primary-light)', color: 'var(--primary)' }}>
                            {r.reconciliationStatus}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.25rem 2rem', borderTop: '1px solid var(--border-color)' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Showing <strong style={{ color: 'var(--text-primary)' }}>{indexOfFirstItem + 1}</strong> to <strong style={{ color: 'var(--text-primary)' }}>{Math.min(indexOfLastItem, sortedResults.length)}</strong> of <strong style={{ color: 'var(--text-primary)' }}>{sortedResults.length}</strong> entries
                </span>
                
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button 
                    className="secondary" 
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
                  >
                    Previous
                  </button>
                  <span style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem', alignSelf: 'center', color: 'var(--text-secondary)' }}>
                    Page {currentPage} of {totalPages}
                  </span>
                  <button 
                    className="secondary" 
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    style={{ padding: '0.4rem 0.8rem', fontSize: '0.85rem' }}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Slider Drawer Preview */}
      {selectedTxn && (
        <DetailsDrawer 
          transaction={selectedTxn} 
          onClose={() => setSelectedTxn(null)} 
          onSaveRemarks={() => {
            loadResults(); // Refresh table status values
          }}
        />
      )}

    </div>
  );
};

export default ReconciliationView;
