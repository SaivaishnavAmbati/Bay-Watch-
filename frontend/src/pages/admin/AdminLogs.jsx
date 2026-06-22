import React, { useState, useEffect } from 'react';
import { fetchAudits } from '../../services/reconciliation';
import { Search, RefreshCw, AlertCircle, Calendar, Shield, Database, ArrowUpDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const AdminLogs = () => {
  const navigate = useNavigate();
  const [audits, setAudits] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters & Page state
  const [search, setSearch] = useState('');
  const [serviceFilter, setServiceFilter] = useState('ALL');
  const [eventTypeFilter, setEventTypeFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc'); // Newer logs first by default
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;

  const loadAudits = async () => {
    setIsLoading(true);
    try {
      const data = await fetchAudits();
      setAudits(data || []);
    } catch (e) {
      console.error('Failed to load audit logs', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAudits();
  }, []);

  // Filter Logic
  const filteredAudits = audits
    .filter(a => {
      // Search event type or service
      if (!search.trim()) return true;
      const term = search.toLowerCase().trim();
      return (
        (a.eventType && a.eventType.toLowerCase().includes(term)) ||
        (a.sourceService && a.sourceService.toLowerCase().includes(term)) ||
        (a.details && a.details.toLowerCase().includes(term))
      );
    })
    .filter(a => {
      if (serviceFilter === 'ALL') return true;
      return a.sourceService === serviceFilter;
    })
    .filter(a => {
      if (eventTypeFilter === 'ALL') return true;
      return a.eventType === eventTypeFilter;
    });

  // Sort Logic
  const sortedAudits = [...filteredAudits].sort((a, b) => {
    let valA = a[sortBy] || '';
    let valB = b[sortBy] || '';

    if (sortBy === 'createdAt') {
      valA = new Date(valA).getTime();
      valB = new Date(valB).getTime();
    }

    if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
    if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  });

  // Pagination Logic
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = sortedAudits.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(sortedAudits.length / itemsPerPage);

  const toggleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('asc');
    }
    setCurrentPage(1);
  };

  // Get distinct list of services and event types for filter options
  const uniqueServices = Array.from(new Set(audits.map(a => a.sourceService).filter(Boolean)));
  const uniqueEventTypes = Array.from(new Set(audits.map(a => a.eventType).filter(Boolean)));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Title block */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Shield size={28} color="var(--primary)" /> System Audit Logs
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            Security compliance logs tracking files ingestion, batch executions, and authorization sessions.
          </p>
        </div>
        <div>
          <button className="secondary" onClick={loadAudits} title="Reload logs">
            <RefreshCw size={16} /> Reload logs
          </button>
        </div>
      </div>

      {/* Filter Parameters */}
      <div className="glass-panel" style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', padding: '1rem' }}>
        {/* Search text box */}
        <div style={{ position: 'relative', flexGrow: 1, minWidth: '240px' }}>
          <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-tertiary)' }} />
          <input 
            type="text" 
            placeholder="Search event type, service, or parameters..." 
            value={search}
            onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
            style={{ paddingLeft: '2.5rem' }}
          />
        </div>

        {/* Source microservice */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '180px' }}>
          <Database size={14} color="var(--text-tertiary)" />
          <select value={serviceFilter} onChange={(e) => { setServiceFilter(e.target.value); setCurrentPage(1); }} style={{ padding: '0.6rem' }}>
            <option value="ALL">All Services</option>
            {uniqueServices.map((srv, idx) => (
              <option key={idx} value={srv}>{srv}</option>
            ))}
          </select>
        </div>

        {/* Event category filter */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: '180px' }}>
          <Calendar size={14} color="var(--text-tertiary)" />
          <select value={eventTypeFilter} onChange={(e) => { setEventTypeFilter(e.target.value); setCurrentPage(1); }} style={{ padding: '0.6rem' }}>
            <option value="ALL">All Event Types</option>
            {uniqueEventTypes.map((et, idx) => (
              <option key={idx} value={et}>{et}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Main logs display list */}
      <div className="glass-panel" style={{ padding: 0, overflow: 'hidden' }}>
        {isLoading ? (
          <div style={{ padding: '4rem', textAlign: 'center' }}>
            <div className="skeleton" style={{ width: '80px', height: '80px', borderRadius: '50%', margin: '0 auto 1.5rem' }} />
            <div className="skeleton" style={{ width: '200px', height: '20px', margin: '0 auto 0.5rem' }} />
            <div className="skeleton" style={{ width: '150px', height: '14px', margin: '0 auto' }} />
          </div>
        ) : sortedAudits.length === 0 ? (
          <div style={{ padding: '4rem', textAlign: 'center', color: 'var(--text-tertiary)' }}>
            <AlertCircle size={48} style={{ margin: '0 auto 1rem', color: 'var(--text-tertiary)' }} />
            <h3>No Audit Entries Found</h3>
            <p style={{ fontSize: '0.9rem', marginTop: '0.5rem' }}>No system events matching the specified criteria have been processed.</p>
          </div>
        ) : (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th onClick={() => toggleSort('createdAt')} style={{ cursor: 'pointer' }}>
                      Timestamp <ArrowUpDown size={12} style={{ marginLeft: '4px' }} />
                    </th>
                    <th onClick={() => toggleSort('eventType')} style={{ cursor: 'pointer' }}>
                      Event Type <ArrowUpDown size={12} style={{ marginLeft: '4px' }} />
                    </th>
                    <th onClick={() => toggleSort('sourceService')} style={{ cursor: 'pointer' }}>
                      Service <ArrowUpDown size={12} style={{ marginLeft: '4px' }} />
                    </th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {currentItems.map((a, i) => (
                    <tr key={i}>
                      <td style={{ fontWeight: 600, fontSize: '0.85rem' }}>
                        {new Date(a.createdAt).toLocaleString()}
                      </td>
                      <td>
                        <span className="status-badge" style={{ background: 'var(--primary-light)', color: 'var(--primary)', fontSize: '0.7rem' }}>
                          {a.eventType}
                        </span>
                      </td>
                      <td>
                        <span className="status-badge status-warning" style={{ fontSize: '0.7rem' }}>
                          {a.sourceService}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        {a.details || JSON.stringify(a)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.25rem 2rem', borderTop: '1px solid var(--border-color)' }}>
                <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  Showing <strong style={{ color: 'var(--text-primary)' }}>{indexOfFirstItem + 1}</strong> to <strong style={{ color: 'var(--text-primary)' }}>{Math.min(indexOfLastItem, sortedAudits.length)}</strong> of <strong style={{ color: 'var(--text-primary)' }}>{sortedAudits.length}</strong> events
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

    </div>
  );
};

export default AdminLogs;
