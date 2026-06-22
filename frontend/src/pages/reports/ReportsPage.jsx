import React, { useState, useEffect } from 'react';
import { fetchResults } from '../../services/reconciliation';
import { 
  FileSpreadsheet, Download, RefreshCw, BarChart2, Calendar, 
  ChevronRight, AlertTriangle, ShieldCheck, CheckCircle2 
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const ReportsPage = () => {
  const navigate = useNavigate();
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [reportType, setReportType] = useState('SUMMARY'); // 'SUMMARY', 'DETAILED_MISMATCH', 'PERFORMANCE'
  const [bankFilter, setBankFilter] = useState('ALL');
  const [timeframe, setTimeframe] = useState('ALL'); // 'ALL', 'DAILY', 'WEEKLY', 'MONTHLY'
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const loadResults = async () => {
    setIsLoading(true);
    try {
      const data = await fetchResults();
      setResults(data || []);
    } catch (e) {
      console.error('Failed to load data for reports', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadResults();
  }, []);

  // Filter logic based on choices
  const getFilteredData = () => {
    return results.filter(r => {
      // Bank filter
      if (bankFilter !== 'ALL' && bankFilter !== 'AllBanks' && bankFilter !== 'ALL_BANKS' && bankFilter !== 'All_Banks' && r.sourceSystem !== bankFilter) {
        return false;
      }
      
      // Date filter (if startDate / endDate specified)
      // Since mock dates might not always exist on records, we check businessDate if present
      if (startDate || endDate) {
        const itemDateStr = r.businessDate || new Date().toISOString().split('T')[0];
        const itemDate = new Date(itemDateStr);
        if (startDate && itemDate < new Date(startDate)) return false;
        if (endDate && itemDate > new Date(endDate)) return false;
      }

      // Timeframe quick filters (assuming mock businessDate or current date)
      if (timeframe !== 'ALL') {
        const itemDateStr = r.businessDate || new Date().toISOString().split('T')[0];
        const itemDate = new Date(itemDateStr);
        const today = new Date();
        const diffTime = Math.abs(today - itemDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (timeframe === 'DAILY' && diffDays > 1) return false;
        if (timeframe === 'WEEKLY' && diffDays > 7) return false;
        if (timeframe === 'MONTHLY' && diffDays > 30) return false;
      }

      return true;
    });
  };

  const filtered = getFilteredData();

  // Aggregate stats by source bank
  const getAggregatedReport = () => {
    const banks = ['HDFC', 'ICICI', 'SBI', 'AXIS'];
    const summary = banks.map(bank => {
      const bankData = filtered.filter(r => r.sourceSystem === bank);
      const total = bankData.length;
      const matched = bankData.filter(r => r.reconciliationStatus === 'MATCHED').length;
      const amountMismatch = bankData.filter(r => r.reconciliationStatus === 'AMOUNT_MISMATCH').length;
      const statusMismatch = bankData.filter(r => r.reconciliationStatus === 'STATUS_MISMATCH').length;
      const missingGateway = bankData.filter(r => r.reconciliationStatus === 'MISSING_IN_GATEWAY').length;
      const successRate = total > 0 ? ((matched / total) * 100).toFixed(1) : '0.0';

      return {
        bank,
        total,
        matched,
        amountMismatch,
        statusMismatch,
        missingGateway,
        successRate
      };
    });

    // Add totals row
    const totalProcessed = filtered.length;
    const totalMatched = filtered.filter(r => r.reconciliationStatus === 'MATCHED').length;
    const totalAmountMismatch = filtered.filter(r => r.reconciliationStatus === 'AMOUNT_MISMATCH').length;
    const totalStatusMismatch = filtered.filter(r => r.reconciliationStatus === 'STATUS_MISMATCH').length;
    const totalMissingGateway = filtered.filter(r => r.reconciliationStatus === 'MISSING_IN_GATEWAY').length;
    const totalSuccessRate = totalProcessed > 0 ? ((totalMatched / totalProcessed) * 100).toFixed(1) : '0.0';

    summary.push({
      bank: 'Total / Average',
      total: totalProcessed,
      matched: totalMatched,
      amountMismatch: totalAmountMismatch,
      statusMismatch: totalStatusMismatch,
      missingGateway: totalMissingGateway,
      successRate: totalSuccessRate,
      isTotal: true
    });

    return summary;
  };

  const summaryReport = getAggregatedReport();

  // CSV Exporter
  const exportReport = (format) => {
    let content = '';
    let filename = `report_${reportType.toLowerCase()}_${new Date().toISOString().split('T')[0]}`;
    const delimiter = format === 'CSV' ? ',' : '\t';
    const extension = format === 'CSV' ? 'csv' : 'xls';
    const mime = format === 'CSV' ? 'text/csv;charset=utf-8,' : 'application/vnd.ms-excel;charset=utf-8,';

    if (reportType === 'SUMMARY') {
      content += `Bank${delimiter}Total Records${delimiter}Matched${delimiter}Amount Mismatch${delimiter}Status Mismatch${delimiter}Missing in Gateway${delimiter}Success Rate (%)\n`;
      summaryReport.forEach(row => {
        content += `${row.bank}${delimiter}${row.total}${delimiter}${row.matched}${delimiter}${row.amountMismatch}${delimiter}${row.statusMismatch}${delimiter}${row.missingGateway}${delimiter}${row.successRate}\n`;
      });
    } else if (reportType === 'DETAILED_MISMATCH') {
      content += `Transaction ID${delimiter}Source Bank${delimiter}Bank Amount${delimiter}Reconciliation Status${delimiter}Bank Status${delimiter}Gateway Status\n`;
      const mismatches = filtered.filter(r => r.reconciliationStatus !== 'MATCHED');
      mismatches.forEach(r => {
        content += `${r.txnId}${delimiter}${r.sourceSystem}${delimiter}${r.bankAmount}${delimiter}${r.reconciliationStatus}${delimiter}${r.bankStatus}${delimiter}${r.gatewayStatus || 'MISSING'}\n`;
      });
    } else {
      // PERFORMANCE
      content += `Metric${delimiter}Value\n`;
      const total = filtered.length;
      const matched = filtered.filter(r => r.reconciliationStatus === 'MATCHED').length;
      const mismatches = total - matched;
      content += `Total Transactions Processed${delimiter}${total}\n`;
      content += `Overall Match Integrity Rate${delimiter}${total > 0 ? ((matched / total) * 100).toFixed(2) + '%' : '0%'}\n`;
      content += `Unreconciled Discrepancy Rate${delimiter}${total > 0 ? ((mismatches / total) * 100).toFixed(2) + '%' : '0%'}\n`;
      content += `Aging Unresolved (Estimates)${delimiter}${Object.keys(JSON.parse(localStorage.getItem('baywatch_remarks') || '{}')).length} Items\n`;
    }

    const encodedUri = encodeURI(`data:${mime}${content}`);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${filename}.${extension}`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* Title block */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.02em' }}>
            Operational Reports Center
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
            Compile data extracts, success integrity rate distributions, and ledger analysis.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="secondary" onClick={loadResults} title="Reload base datasets">
            <RefreshCw size={16} />
          </button>
          <button onClick={() => exportReport('CSV')} disabled={filtered.length === 0}>
            <Download size={16} /> Export CSV
          </button>
          <button onClick={() => exportReport('EXCEL')} className="secondary" disabled={filtered.length === 0}>
            <FileSpreadsheet size={16} /> Export Excel
          </button>
        </div>
      </div>

      {/* Filter Parameters Widget */}
      <div className="glass-panel" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1.25rem' }}>
        <div className="form-group" style={{ marginBottom: 0 }}>
          <label>Report Template</label>
          <select value={reportType} onChange={(e) => setReportType(e.target.value)}>
            <option value="SUMMARY">Bank Integrity Aggregated Summary</option>
            <option value="DETAILED_MISMATCH">Detailed Mismatches Extract</option>
            <option value="PERFORMANCE">Operations Performance Analysis</option>
          </select>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label>Source Bank</label>
          <select value={bankFilter} onChange={(e) => setBankFilter(e.target.value)}>
            <option value="ALL">All Banks Combined</option>
            <option value="HDFC">HDFC Bank Only</option>
            <option value="ICICI">ICICI Bank Only</option>
            <option value="SBI">State Bank of India Only</option>
            <option value="AXIS">Axis Bank Only</option>
          </select>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label>Quick Timeframe</label>
          <select value={timeframe} onChange={(e) => setTimeframe(e.target.value)}>
            <option value="ALL">All Available Dates</option>
            <option value="DAILY">Last 24 Hours</option>
            <option value="WEEKLY">Last 7 Days</option>
            <option value="MONTHLY">Last 30 Days</option>
          </select>
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label>From Date</label>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>

        <div className="form-group" style={{ marginBottom: 0 }}>
          <label>To Date</label>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>
      </div>

      {/* Dynamic Report Content Rendering */}
      <div className="glass-panel" style={{ padding: '1.5rem' }}>
        {isLoading ? (
          <div style={{ padding: '3rem', textAlign: 'center' }}>
            <div className="skeleton" style={{ width: '120px', height: '20px', margin: '0 auto 1rem' }} />
            <div className="skeleton" style={{ width: '300px', height: '14px', margin: '0 auto' }} />
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3rem var(--spacing-xl)', color: 'var(--text-tertiary)' }}>
            <AlertTriangle size={36} style={{ marginBottom: '1rem', color: 'var(--warning)' }} />
            <h4>No Records Available for Filters</h4>
            <p style={{ fontSize: '0.85rem', marginTop: '0.5rem' }}>Verify date parameter boundaries or ensure data uploads are active.</p>
          </div>
        ) : (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                {reportType === 'SUMMARY' && 'Bank Integrity Aggregated Summary'}
                {reportType === 'DETAILED_MISMATCH' && 'Detailed Mismatches Extract'}
                {reportType === 'PERFORMANCE' && 'Operations Performance Analysis'}
              </h3>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', background: 'var(--input-bg)', padding: '0.25rem 0.75rem', borderRadius: '4px' }}>
                Records scope: <strong>{filtered.length}</strong>
              </span>
            </div>

            {reportType === 'SUMMARY' && (
              <div style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Bank</th>
                      <th>Total Records</th>
                      <th>Matched</th>
                      <th>Amount Mismatches</th>
                      <th>Status Mismatches</th>
                      <th>Missing in Gateway</th>
                      <th>Success Rate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summaryReport.map((row, i) => (
                      <tr key={i} style={row.isTotal ? { borderTop: '2px solid var(--text-primary)', fontWeight: 'bold' } : {}}>
                        <td style={row.isTotal ? {} : { fontWeight: 600 }}>{row.bank}</td>
                        <td>{row.total}</td>
                        <td style={{ color: 'var(--accent)' }}>{row.matched}</td>
                        <td style={{ color: 'var(--warning)' }}>{row.amountMismatch}</td>
                        <td style={{ color: 'var(--danger)' }}>{row.statusMismatch}</td>
                        <td style={{ color: 'var(--text-secondary)' }}>{row.missingGateway}</td>
                        <td style={{ fontWeight: 700 }}>{row.successRate}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {reportType === 'DETAILED_MISMATCH' && (
              <div style={{ overflowX: 'auto' }}>
                <table>
                  <thead>
                    <tr>
                      <th>Txn ID</th>
                      <th>Source Bank</th>
                      <th>Bank Amount</th>
                      <th>Discrepancy Status</th>
                      <th>Bank Ledger</th>
                      <th>Gateway Ledger</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered
                      .filter(r => r.reconciliationStatus !== 'MATCHED')
                      .slice(0, 20)
                      .map((r, i) => (
                        <tr key={i}>
                          <td style={{ fontWeight: 600 }}>{r.txnId}</td>
                          <td>{r.sourceSystem}</td>
                          <td>${r.bankAmount}</td>
                          <td>
                            <span className="status-badge" style={{ background: 'var(--danger-light)', color: 'var(--danger)' }}>
                              {r.reconciliationStatus}
                            </span>
                          </td>
                          <td>
                            <span className="status-badge status-success">{r.bankStatus}</span>
                          </td>
                          <td>
                            <span className={`status-badge ${r.gatewayStatus ? 'status-success' : 'status-failed'}`}>
                              {r.gatewayStatus || 'MISSING'}
                            </span>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
                {filtered.filter(r => r.reconciliationStatus !== 'MATCHED').length > 20 && (
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', marginTop: '1rem', textAlign: 'center' }}>
                    Showing top 20 mismatch extracts. Download the full CSV/Excel reports to view all items.
                  </p>
                )}
              </div>
            )}

            {reportType === 'PERFORMANCE' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem', marginTop: '0.5rem' }}>
                <div className="glass-panel" style={{ background: 'var(--input-bg)' }}>
                  <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    <ShieldCheck size={16} color="var(--accent)" /> System Reliability Score
                  </h4>
                  <div style={{ fontSize: '2.5rem', fontWeight: 800, margin: '1rem 0 0.5rem', color: 'var(--accent)' }}>
                    {filtered.length > 0 ? ((filtered.filter(r => r.reconciliationStatus === 'MATCHED').length / filtered.length) * 100).toFixed(1) : '0.0'}%
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>
                    Ratio of perfectly matched ledgers relative to all incoming data stream files.
                  </p>
                </div>

                <div className="glass-panel" style={{ background: 'var(--input-bg)' }}>
                  <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    <AlertTriangle size={16} color="var(--danger)" /> Operational Risk Level
                  </h4>
                  <div style={{ fontSize: '2.5rem', fontWeight: 800, margin: '1rem 0 0.5rem', color: 'var(--danger)' }}>
                    {filtered.length > 0 ? (((filtered.filter(r => r.reconciliationStatus !== 'MATCHED').length) / filtered.length) * 100).toFixed(1) : '0.0'}%
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>
                    Ratio of discrepancies requiring immediate investigation or support ticketing.
                  </p>
                </div>

                <div className="glass-panel" style={{ background: 'var(--input-bg)' }}>
                  <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    <CheckCircle2 size={16} color="var(--primary)" /> Investigation Backlog
                  </h4>
                  <div style={{ fontSize: '2.5rem', fontWeight: 800, margin: '1rem 0 0.5rem', color: 'var(--primary)' }}>
                    {Object.keys(JSON.parse(localStorage.getItem('baywatch_remarks') || '{}')).length}
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)' }}>
                    Total unresolved local investigation notes flagged across matching cycles.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

    </div>
  );
};

export default ReportsPage;
