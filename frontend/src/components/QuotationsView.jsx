import React, { useState, useEffect, useMemo } from "react";
import { normalizeQuote } from "../utils/normalizeQuote"
import axios from "axios";
import API_BASE_URL from '../config/api';
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
} from '@tanstack/react-table';

const QuotePage = ({ setCurrentView, setQuoteData, currentUser }) => {
  const [quotes, setQuotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [globalFilter, setGlobalFilter] = useState("");
  const [referenceFilter, setReferenceFilter] = useState("");
  const [showAllRegions, setShowAllRegions] = useState(false);

  // Fetch quotes from backend with regional filtering
  useEffect(() => {
    const fetchQuotes = async () => {
      setLoading(true);
      try {
        // ✅ Build query parameters with regional office filter
        const params = new URLSearchParams();

        // Add user_id if you want to filter by user
        if (currentUser?.id) {
          // params.append('user_id', currentUser.id);
        }

        // ✅ Regional filtering logic
        if (currentUser?.isAdmin && showAllRegions) {
          // Admin viewing all regions
          params.append('all', 'true');
          console.log('👑 Admin mode: Fetching all quotes from all regions');
        } else if (currentUser?.regionalOffice) {
          // Regular user or admin viewing their region only
          params.append('regional_office', currentUser.regionalOffice);
          console.log(`🔍 Filtering quotes by regional office: ${currentUser.regionalOffice}`);
        }

        const queryString = params.toString();
        const url = `${API_BASE_URL}/api/quotes${queryString ? `?${queryString}` : ''}`;

        console.log('📡 Fetching quotes from:', url);
        const response = await axios.get(url);

        if (Array.isArray(response.data)) {
          console.log(`✅ Loaded ${response.data.length} quotes`);
          setQuotes(response.data);
        } else if (response.data.success && Array.isArray(response.data.quotes)) {
          console.log(`✅ Loaded ${response.data.quotes.length} quotes`);
          setQuotes(response.data.quotes);
        } else {
          setError("Unexpected response format");
        }
      } catch (err) {
        console.error("❌ Error fetching quotes:", err);
        setError("Failed to connect to server");
      } finally {
        setLoading(false);
      }
    };

    fetchQuotes();
  }, [currentUser, showAllRegions]);

  // Process data for table
  const data = useMemo(() => {
    return quotes.map(quote => ({
      ...quote,
      referenceNo: quote.reference_number,
      calculatedPremium: quote.calculated_premium || quote.calculatedPremium,
      adjustedPremium: quote.adjusted_premium || quote.adjustedPremium,
      regionalOffice: quote.regional_office || quote.regionalOffice,
      created_at: new Date(quote.created_at),
      updated_at: new Date(quote.updated_at),
    }));
  }, [quotes]);

  // Define table columns (keeping existing columns)
  const columns = useMemo(() => [
    {
      accessorKey: 'referenceNo',
      header: 'Reference Number',
      cell: info => (
        <button
          className="btn-link"
          onClick={() => loadQuote(info.row.original)}
          style={{ color: '#007bff', textDecoration: 'underline', background: 'none', border: 'none', cursor: 'pointer' }}
        >
          {info.getValue()}
        </button>
      ),
    },
    {
      accessorKey: 'regionalOffice',
      header: 'Regional Office',
    },
    {
      accessorKey: 'underwriter',
      header: 'Underwriter',
    },
    {
      accessorKey: 'cedant',
      header: 'Cedant',
    },
    {
      accessorKey: 'insured',
      header: 'Insured',
    },
    {
      accessorKey: 'broker',
      header: 'Broker',
    },
    {
      accessorFn: row => row.uwStatus?.label || row.status || '',
      id: 'uwStatus',
      header: 'UW Status',
    },
    {
      accessorFn: row => {
        if (typeof row.occupancy === 'object' && row.occupancy?.label) {
          return row.occupancy.label;
        }
        return row.occupancy || '';
      },
      id: 'occupancy',
      header: 'Occupancy',
    },
    {
      accessorFn: row => {
        if (typeof row.security === 'object' && row.security?.label) {
          return row.security.label;
        }
        return row.security || '';
      },
      id: 'security',
      header: 'Security Level',
    },
    {
      accessorKey: 'startDate',
      header: 'Cover Start',
      cell: info => {
        const value = info.getValue();
        if (!value) return '';
        const date = typeof value === 'string' ? new Date(value) : value;
        return date instanceof Date && !isNaN(date) ? date.toLocaleDateString() : '';
      },
    },
    {
      accessorKey: 'endDate',
      header: 'Cover End',
      cell: info => {
        const value = info.getValue();
        if (!value) return '';
        const date = typeof value === 'string' ? new Date(value) : value;
        return date instanceof Date && !isNaN(date) ? date.toLocaleDateString() : '';
      },
    },
    {
      accessorFn: row => {
        if (typeof row.country === 'object' && row.country?.label) {
          return row.country.label;
        }
        return row.country || '';
      },
      id: 'country',
      header: 'Country',
    },
    {
      accessorFn: row => row.reinsuranceType?.label || '',
      id: 'reinsuranceType',
      header: 'Reinsurance Type',
    },
    {
      accessorFn: row => {
        if (typeof row.currency === 'object' && row.currency?.label) {
          return row.currency.label;
        }
        return row.currency || '';
      },
      id: 'currency',
      header: 'Currency',
    },
    {
      accessorFn: row => row.topLocLimit || '',
      id: 'topLocLimit',
      header: 'Top Location Limit',
    },
    {
      accessorFn: row => row.boa?.label || '',
      id: 'boa',
      header: 'Basis Of Acceptance',
    },
    {
      accessorFn: row => row.arcShare || '',
      id: 'arcShare',
      header: "Proposed Africa Re's Share",
    },
    {
      accessorFn: row => {
        const parts = [];
        if (row.policyWording?.label) parts.push(row.policyWording.label);
        if (row.t3i) parts.push(row.t3i);
        return parts.join(', ');
      },
      id: 'policyWording',
      header: 'Applicable Policy Wording',
    },
    {
      accessorFn: row => {
        if (typeof row.warCoverageRequired === 'object' && row.warCoverageRequired?.label) {
          return row.warCoverageRequired.label;
        }
        return row.warCoverageRequired || '';
      },
      id: 'warCoverageRequired',
      header: "War Coverage Required",
    },
    {
      accessorFn: row => {
        if (typeof row.miningRisk === 'object' && row.miningRisk?.label) {
          return row.miningRisk.label;
        }
        return row.miningRisk || '';
      },
      id: 'miningRisk',
      header: "Mining Risk",
    },
    {
      accessorFn: row => {
        if (typeof row.governmentAsset === 'object' && row.governmentAsset?.label) {
          return row.governmentAsset.label;
        }
        return row.governmentAsset || '';
      },
      id: 'governmentAsset',
      header: "Government Asset",
    },
    {
      accessorFn: row => {
        if (typeof row.pastThreats === 'object' && row.pastThreats?.label) {
          return row.pastThreats.label;
        }
        return row.pastThreats || '';
      },
      id: 'pastThreats',
      header: "Past Threats",
    },
    {
      accessorFn: row => {
        if (typeof row.constructionRisk === 'object' && row.constructionRisk?.label) {
          return row.constructionRisk.label;
        }
        return row.constructionRisk || '';
      },
      id: 'constructionRisk',
      header: "Construction Risk",
    },
    {
      accessorFn: row => row.levelOfCompletion || '',
      id: 'levelOfCompletion',
      header: "Level Of Completion",
    },
    {
      accessorFn: row => {
        if (typeof row.projectLocation === 'object' && row.projectLocation?.label) {
          return row.projectLocation.label;
        }
        return row.projectLocation || '';
      },
      id: 'projectLocation',
      header: "Project Location",
    },
    {
      accessorFn: row => row.terrorismLimit || '',
      id: 'terrorismLimit',
      header: "Terrorism Liability Limit",
    },
    {
      accessorFn: row => row.lossLimit?.label || row.lossLimit || '',
      id: 'lossLimit',
      header: "Policy / Loss Limit",
    },
    {
      accessorFn: row => row.propDamageLimit?.label || '',
      id: 'propDamageLimit',
      header: "Property Damage Limit",
    },
    {
      accessorFn: row => row.businessintLimit?.label || '',
      id: 'businessintLimit',
      header: "Business Interruption Limit",
    },
    {
      accessorFn: row => row.arcLiability?.label || '',
      id: 'arcLiability',
      header: "ARC Liability",
    },
    {
      accessorKey: 'latitude',
      header: 'Latitude',
      cell: info => info.getValue() || ''
    },
    {
      accessorKey: 'longitude',
      header: 'Longitude',
      cell: info => info.getValue() || ''
    },
    {
      accessorKey: 'ceedingCommission',
      header: 'Ceding Commission (%)',
      cell: info => {
        const value = info.getValue();
        return value ? `${parseFloat(value).toFixed(2)}%` : '';
      },
    },
    {
      accessorKey: 'brokerage',
      header: 'Brokerage (%)',
      cell: info => {
        const value = info.getValue();
        return value ? `${parseFloat(value).toFixed(2)}%` : '';
      },
    },
    {
      accessorKey: 'tax',
      header: 'Tax (%)',
      cell: info => {
        const value = info.getValue();
        return value ? `${parseFloat(value).toFixed(2)}%` : '';
      },
    },
    {
      accessorKey: 'otherDeductions',
      header: 'Other Deductions (%)',
      cell: info => {
        const value = info.getValue();
        return value ? `${parseFloat(value).toFixed(2)}%` : '';
      },
    },
    {
      accessorFn: row => row.subjective1 || '',
      id: 'subjective1',
      header: "Subjective (1)",
    },
    {
      accessorFn: row => row.subjective2 || '',
      id: 'subjective2',
      header: "Subjective (2)",
    },
    {
      accessorFn: row => row.subjective3 || '',
      id: 'subjective3',
      header: "Subjective (3)",
    },
    {
      accessorFn: row => row.pdDeductable?.label || '',
      id: 'pdDeductable',
      header: "PD Deductable",
    },
    {
      accessorFn: row => row.biDeductable?.label || '',
      id: 'biDeductable',
      header: "BI Deductable",
    },
    {
      accessorFn: row => row.tplDeductable?.label || '',
      id: 'tplDeductable',
      header: "TPL Deductable",
    },
    {
      accessorKey: 'calculatedPremium',
      header: 'Calculated Premium',
      cell: info => {
        const value = info.getValue();
        return value ? parseFloat(value).toLocaleString('en-US', {
          style: 'currency',
          currency: 'USD'
        }) : '0.00';
      },
    },
    {
      accessorKey: 'adjustedPremium',
      header: 'Adjusted Premium',
      cell: info => {
        const value = info.getValue();
        return value ? parseFloat(value).toLocaleString('en-US', {
          style: 'currency',
          currency: 'USD'
        }) : '0.00';
      },
    },
    {
      accessorKey: 'created_at',
      header: 'Created',
      cell: info => {
        const value = info.getValue();
        const date = typeof value === 'string' ? new Date(value) : value;
        return date instanceof Date && !isNaN(date) ? date.toLocaleDateString() : '';
      },
    },
    {
      accessorKey: 'updated_at',
      header: 'Last Updated',
      cell: info => {
        const value = info.getValue();
        const date = typeof value === 'string' ? new Date(value) : value;
        return date instanceof Date && !isNaN(date) ? date.toLocaleDateString() : '';
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: info => (
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            className="btn-secondary"
            onClick={() => loadQuote(info.row.original)}
            style={{ padding: '4px 8px', fontSize: '12px' }}
          >
            Edit
          </button>
          <button
            className="btn-secondary"
            onClick={() => duplicateQuote(info.row.original)}
            style={{ padding: '4px 8px', fontSize: '12px' }}
          >
            Duplicate
          </button>
          <button
            className="btn-secondary"
            onClick={() => deleteQuote(info.row.original.referenceNo)}
            style={{ padding: '4px 8px', fontSize: '12px', color: '#dc3545' }}
          >
            Delete
          </button>
        </div>
      ),
    },
  ], []);

  // Create table instance
  const table = useReactTable({
    data,
    columns,
    state: {
      globalFilter,
    },
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: {
        pageSize: 10,
      },
    },
  });

  // Load a quote for editing
  const loadQuote = (quote) => {
    const normalized = normalizeQuote(quote);
    setQuoteData(normalized);
    setCurrentView("basicInfo");
  };

  // Duplicate a quote
  const duplicateQuote = (quote) => {
    const duplicatedQuote = {
      ...quote,
      referenceNo: '',
      reference_number: '',
      id: undefined,
      created_at: undefined,
      updated_at: undefined
    };
    setQuoteData(duplicatedQuote);
    setCurrentView("basicInfo");
  };

  // Delete a quote
  const deleteQuote = async (referenceNumber) => {
    if (!window.confirm(`Are you sure you want to delete quote ${referenceNumber}?`)) {
      return;
    }

    try {
      const response = await axios.delete(
        `${API_BASE_URL}/api/quotes/ref/${referenceNumber}`
      );

      if (response.data.success) {
        setQuotes(quotes.filter(q => q.reference_number !== referenceNumber));
      } else {
        alert("Failed to delete quote");
      }
    } catch (err) {
      console.error("Error deleting quote:", err);
      alert("Failed to delete quote");
    }
  };

  // Search by reference number
  const searchByReference = async () => {
    if (!referenceFilter.trim()) {
      return;
    }

    setLoading(true);
    try {
      // ✅ Include regional office filter in search
      const params = new URLSearchParams({
        reference: referenceFilter.trim()
      });

      if (!showAllRegions && currentUser?.regionalOffice) {
        params.append('regional_office', currentUser.regionalOffice);
      }

      const response = await axios.get(`${API_BASE_URL}/api/quotes/search?${params.toString()}`);
      if (response.data.success) {
        const foundQuotes = response.data.quotes;
        setQuotes(foundQuotes);

        if (foundQuotes.length === 0) {
          alert("No quotes found with that reference number in your region.");
        }
      } else {
        alert("Quote not found");
      }
    } catch (err) {
      console.error("Error searching quote:", err);
      alert("Quote not found or server error");
    } finally {
      setLoading(false);
    }
  };

  // Reset search
  const resetSearch = () => {
    setReferenceFilter("");
    setGlobalFilter("");
    window.location.reload();
  };

  // Export to CSV
  const exportToCSV = () => {
    const headers = columns
      .filter(col => col.id !== 'actions')
      .map(col => col.header);

    const rows = data.map(row =>
      columns
        .filter(col => col.id !== 'actions')
        .map(col => {
          if (col.accessorFn) {
            return col.accessorFn(row) || '';
          }
          return row[col.accessorKey] || '';
        })
    );

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `quotes_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  if (loading) {
    return (
      <div className="luxury-form-container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '400px' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '40px', marginBottom: '15px', animation: 'pulse 1.5s infinite' }}>⏳</div>
          <p style={{ color: 'var(--color-primary)', fontWeight: 'bold' }}>Retrieving Africa Re Quote Database...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="luxury-form-container">
        <div style={{ background: 'rgba(220, 53, 69, 0.05)', padding: '40px', borderRadius: '15px', border: '1px solid #dc3545', textAlign: 'center' }}>
          <div style={{ fontSize: '48px', marginBottom: '20px' }}>⚠️</div>
          <h2 style={{ color: '#dc3545', marginBottom: '10px' }}>Database Access Error</h2>
          <p style={{ color: '#666', marginBottom: '20px' }}>{error}</p>
          <button onClick={() => window.location.reload()} className="btn-luxury-primary">
            Retry Connection
          </button>
        </div>
      </div>
    );
  }


  return (
    <div className="luxury-form-container" style={{ maxWidth: '1400px' }}>
      {/* Luxury Header */}
      <header className="luxury-form-header">
        <div className="form-header-left">
          <div className="form-header-icon-wrapper">
            <span>🗃️</span>
          </div>
          <div className="form-header-title-group">
            <h1 className="form-header-title">Quote Database</h1>
            <span className="form-header-subtitle">
              {currentUser?.isAdmin && showAllRegions ? '👑 Enterprise View: All Regions' : `📍 Regional View: ${currentUser?.regionalOffice}`}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          {currentUser?.isAdmin && (
            <button
              onClick={() => setShowAllRegions(!showAllRegions)}
              className="btn-luxury-gold"
              style={{ fontSize: '13px' }}
            >
              {showAllRegions ? '📍 View My Region' : '🌍 View All Regions'}
            </button>
          )}
          <button onClick={() => setCurrentView("basicInfo")} className="btn-luxury-primary" style={{ fontSize: '14px', padding: '10px 20px' }}>
            + Create New Quote
          </button>
          <button
            onClick={() => setCurrentView("landing")}
            className="btn-luxury-secondary"
            style={{
              fontSize: '14px',
              color: 'var(--text-on-dark)',
              borderColor: 'rgba(255,255,255,0.4)',
              padding: '10px 20px'
            }}
          >
            Back to Dashboard
          </button>
        </div>
      </header>

      <div className="luxury-form-card" style={{ padding: '0', overflow: 'hidden' }}>
        {/* Search & Action Bar */}
        <div style={{ background: 'rgba(33, 35, 73, 0.02)', padding: '20px 30px', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px' }}>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <div style={{ position: 'relative' }}>
              <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', opacity: 0.5 }}>🔍</span>
              <input
                type="text"
                placeholder="Search by reference..."
                className="luxury-input"
                style={{ width: '250px', paddingLeft: '35px', margin: 0, height: '40px' }}
                value={referenceFilter}
                onChange={(e) => setReferenceFilter(e.target.value)}
              />
            </div>
            <button onClick={searchByReference} className="btn-luxury-primary" style={{ height: '40px', padding: '0 20px' }}>
              Search
            </button>
            <button onClick={resetSearch} className="btn-luxury-secondary" style={{ height: '40px' }}>
              Reset
            </button>
          </div>

          <div style={{ display: 'flex', gap: '15px', alignItems: 'center' }}>
            <input
              type="text"
              placeholder="Global filter..."
              className="luxury-input"
              style={{ width: '200px', margin: 0, height: '40px' }}
              value={globalFilter ?? ''}
              onChange={(e) => setGlobalFilter(e.target.value)}
            />
            <button onClick={exportToCSV} className="btn-luxury-gold" style={{ height: '40px' }}>
              📥 Export CSV
            </button>
            <div style={{ fontSize: '12px', color: '#666', borderLeft: '1px solid #ddd', paddingLeft: '15px' }}>
              Showing <strong>{data.length}</strong> entries
            </div>
          </div>
        </div>

        {data.length === 0 ? (
          <div style={{ padding: '100px 40px', textAlign: 'center' }}>
            <div style={{ fontSize: '60px', marginBottom: '20px', opacity: 0.3 }}>📂</div>
            <h3 style={{ color: 'var(--color-primary)' }}>No Quotations Found</h3>
            <p style={{ color: '#666', marginBottom: '30px' }}>There are no records matching your current filter criteria.</p>
            <button onClick={() => setCurrentView("basicInfo")} className="btn-luxury-primary">
              Initialize New Quotation
            </button>
          </div>
        ) : (
          <div className="luxury-table-wrapper" style={{ overflowX: 'auto' }}>
            <style>{`
              .luxury-table { width: 100%; border-collapse: collapse; font-size: 13px; }
              .luxury-table th { background: #f8f9fa; color: var(--color-primary); font-weight: 700; text-align: left; padding: 15px; border-bottom: 2px solid #eee; position: sticky; top: 0; z-index: 5; white-space: nowrap; }
              .luxury-table td { padding: 12px 15px; border-bottom: 1px solid #f0f0f0; transition: background 0.2s; }
              .luxury-table tr:hover td { background: rgba(33, 35, 73, 0.02); }
              .luxury-table tr:last-child td { border-bottom: none; }
              .status-badge { padding: 4px 10px; borderRadius: 20px; font-size: 11px; font-weight: bold; text-transform: uppercase; }
              .btn-action { width: 32px; height: 32px; border-radius: 6px; display: flex; align-items: center; justify-content: center; border: 1px solid #ddd; background: #fff; cursor: pointer; transition: all 0.2s; }
              .btn-action:hover { background: #f0f0f0; transform: translateY(-2px); }
            `}</style>
            <table className="luxury-table">
              <thead>
                {table.getHeaderGroups().map(headerGroup => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map(header => (
                      <th
                        key={header.id}
                        onClick={header.column.getToggleSortingHandler()}
                        style={{ cursor: header.column.getCanSort() ? 'pointer' : 'default' }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {header.column.getCanSort() && (
                            <span style={{ fontSize: '10px', opacity: 0.5 }}>
                              {{ asc: ' ▲', desc: ' ▼' }[header.column.getIsSorted()] ?? ' ↕'}
                            </span>
                          )}
                        </div>
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map(row => (
                  <tr key={row.id}>
                    {row.getVisibleCells().map(cell => (
                      <td key={cell.id}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination bar */}
        {data.length > 0 && (
          <div style={{ padding: '20px 30px', background: '#f8f9fa', borderTop: '1px solid #eee', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', gap: '5px' }}>
              <button className="btn-luxury-secondary" style={{ padding: '5px 10px' }} onClick={() => table.setPageIndex(0)} disabled={!table.getCanPreviousPage()}>«</button>
              <button className="btn-luxury-secondary" style={{ padding: '5px 10px' }} onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>‹</button>
              <button className="btn-luxury-secondary" style={{ padding: '5px 10px' }} onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>›</button>
              <button className="btn-luxury-secondary" style={{ padding: '5px 10px' }} onClick={() => table.setPageIndex(table.getPageCount() - 1)} disabled={!table.getCanNextPage()}>»</button>
            </div>

            <div style={{ fontSize: '13px', color: '#666' }}>
              Page <strong>{table.getState().pagination.pageIndex + 1}</strong> of <strong>{table.getPageCount()}</strong>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
              <div style={{ fontSize: '13px' }}>
                Show
                <select
                  value={table.getState().pagination.pageSize}
                  onChange={e => table.setPageSize(Number(e.target.value))}
                  style={{ margin: '0 8px', padding: '4px 8px', borderRadius: '4px', border: '1px solid #ddd' }}
                >
                  {[10, 20, 30, 50].map(pageSize => <option key={pageSize} value={pageSize}>{pageSize}</option>)}
                </select>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};


export default QuotePage;
