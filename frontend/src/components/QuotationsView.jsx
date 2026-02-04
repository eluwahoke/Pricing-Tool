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
      <div className="quote-page-container">
        <div className="table-loading">Loading quotes...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="quote-page-container">
        <div className="table-empty">
          <div className="table-empty-icon">⚠️</div>
          <div>Error: {error}</div>
          <button onClick={() => window.location.reload()} className="btn-primary" style={{ marginTop: '16px' }}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="quote-page-container">
      <header className="tool-header">
        <img 
          src="/arclogo2.png" 
          alt="ARC Logo" 
          className="arc-logo"
        />

        <div>
          <h1>Quote Database ({data.length} quotes)</h1>
          {/* ✅ Show regional filter status */}
          <p style={{ fontSize: '14px', color: '#666', margin: '5px 0 0 0' }}>
            {currentUser?.isAdmin && showAllRegions ? (
              <span>👑 Viewing all regions</span>
            ) : (
              <span>📍 Viewing {currentUser?.regionalOffice} region only</span>
            )}
          </p>
        </div>

        <div className="header-buttons">
          {/* ✅ Admin toggle for viewing all regions */}
          {currentUser?.isAdmin && (
            <button 
              onClick={() => setShowAllRegions(!showAllRegions)}
              className="btn-secondary"
              style={{ marginRight: '10px' }}
            >
              {showAllRegions ? '📍 Show My Region Only' : '🌍 Show All Regions'}
            </button>
          )}
          <button onClick={() => setCurrentView("basicInfo")} className="btn-primary">
            New Quote
          </button>
          <button onClick={() => setCurrentView("landing")} className="btn-back">
            Back to Dashboard
          </button>
        </div>
      </header>

      {/* Search and Filter Section */}
      <div className="quote-actions">
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <input
            type="text"
            placeholder="Search by reference number..."
            value={referenceFilter}
            onChange={(e) => setReferenceFilter(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: '4px', border: '1px solid #ddd' }}
          />
          <button onClick={searchByReference} className="btn-secondary">
            Search
          </button>
          <button onClick={resetSearch} className="btn-secondary">
            Reset
          </button>
        </div>
        
        <div style={{ display: 'flex', gap: '12px' }}>
          <input
            type="text"
            placeholder="Search all fields..."
            value={globalFilter ?? ''}
            onChange={(e) => setGlobalFilter(e.target.value)}
            style={{ padding: '8px 12px', borderRadius: '4px', border: '1px solid #ddd' }}
          />
          <button onClick={exportToCSV} className="btn-primary">Export CSV</button>
        </div>
      </div>

      {data.length === 0 ? (
        <div className="table-empty">
          <div className="table-empty-icon">📄</div>
          <div>No quotes found{!showAllRegions && currentUser?.regionalOffice && ` in ${currentUser.regionalOffice}`}</div>
          <button 
            onClick={() => setCurrentView("basicInfo")} 
            className="btn-primary" 
            style={{ marginTop: '16px' }}
          >
            Create Your First Quote
          </button>
        </div>
      ) : (
        <>
          <div className="table-container">
            <table className="quotes-table">
              <thead>
                {table.getHeaderGroups().map(headerGroup => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map(header => (
                      <th 
                        key={header.id}
                        onClick={header.column.getToggleSortingHandler()}
                        className={`table-header ${header.column.getCanSort() ? 'sortable' : ''} ${
                          header.column.getIsSorted() ? 'sorted' : ''
                        }`}
                      >
                        <div className="header-content">
                          <span className="header-text">
                            {header.isPlaceholder
                              ? null
                              : flexRender(
                                  header.column.columnDef.header,
                                  header.getContext()
                                )}
                          </span>
                          {header.column.getCanSort() && (
                            <span className="sort-indicator">
                              {{
                                asc: '🔼',
                                desc: '🔽',
                              }[header.column.getIsSorted()] ?? '↕️'}
                            </span>
                          )}
                        </div>
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map((row, index) => (
                  <tr key={row.id} className={`table-row ${index % 2 === 0 ? 'even' : 'odd'}`}>
                    {row.getVisibleCells().map(cell => (
                      <td key={cell.id} className="table-cell">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pagination">
            <div className="pagination-controls">
              <button
                className="pagination-btn"
                onClick={() => table.setPageIndex(0)}
                disabled={!table.getCanPreviousPage()}
              >
                {'<<'}
              </button>
              <button
                className="pagination-btn"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                {'<'}
              </button>
              <button
                className="pagination-btn"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                {'>'}
              </button>
              <button
                className="pagination-btn"
                onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                disabled={!table.getCanNextPage()}
              >
                {'>>'}
              </button>
            </div>
            
            <div className="pagination-info">
              <span>
                Page <strong>{table.getState().pagination.pageIndex + 1}</strong> of{' '}
                <strong>{table.getPageCount()}</strong>
              </span>
              
              <div className="page-jump">
                <label>Go to page:</label>
                <input
                  type="number"
                  defaultValue={table.getState().pagination.pageIndex + 1}
                  onChange={e => {
                    const page = e.target.value ? Number(e.target.value) - 1 : 0
                    table.setPageIndex(page)
                  }}
                  className="page-input"
                />
              </div>
              
              <div className="page-size">
                <label>Show:</label>
                <select
                  value={table.getState().pagination.pageSize}
                  onChange={e => table.setPageSize(Number(e.target.value))}
                  className="page-size-select"
                >
                  {[10, 20, 30, 40, 50].map(pageSize => (
                    <option key={pageSize} value={pageSize}>
                      {pageSize}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default QuotePage;