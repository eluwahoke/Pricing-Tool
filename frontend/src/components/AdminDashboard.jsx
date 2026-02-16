import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { clearSelectOptionsCache } from "../utils/selectOptions";
import "../styles/admin.css";
import API_BASE_URL from '../config/api';

const AdminDashboard = ({ setCurrentView }) => {
  const [activeTab, setActiveTab] = useState("selectOptions");
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState("");
  const [currentItem, setCurrentItem] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [toast, setToast] = useState(null);
  const fileInputRef = useRef(null);

  // Data states - ✅ Initialize as empty arrays
  const [quotes, setQuotes] = useState([]);
  const [selectOptions, setSelectOptions] = useState([]);
  const [baseRates, setBaseRates] = useState([]);
  const [countryRates, setCountryRates] = useState([]);
  const [firstLossRates, setFirstLossRates] = useState([]);
  const [underwriters, setUnderwriters] = useState([]);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const invalidateSelectOptionsCache = () => {
    console.log("🗑️ Clearing select options cache...");
    clearSelectOptionsCache();
    showToast("✅ Cache cleared - refresh pricing pages to see changes", "success");
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  // ✅ FIXED: Removed $ before template literals
  const fetchData = async () => {
    setLoading(true);
    try {
      switch (activeTab) {
        case "quotes":
          const quotesRes = await axios.get(`${API_BASE_URL}/api/quotes`);
          setQuotes(Array.isArray(quotesRes.data) ? quotesRes.data : []);
          break;
        case "selectOptions":
          const optionsRes = await axios.get(`${API_BASE_URL}/api/csv/select-options`);
          setSelectOptions(Array.isArray(optionsRes.data) ? optionsRes.data : []);
          break;
        case "baseRates":
          const baseRes = await axios.get(`${API_BASE_URL}/api/csv/base-rates`);
          setBaseRates(Array.isArray(baseRes.data) ? baseRes.data : []);
          break;
        case "countryRates":
          const countryRes = await axios.get(`${API_BASE_URL}/api/csv/country-rates`);
          setCountryRates(Array.isArray(countryRes.data) ? countryRes.data : []);
          break;
        case "firstLossRates":
          const flossRes = await axios.get(`${API_BASE_URL}/api/csv/first-loss-rates`);
          setFirstLossRates(Array.isArray(flossRes.data) ? flossRes.data : []);
          break;
        case "underwriters":
          const underwritersRes = await axios.get(`${API_BASE_URL}/api/csv/underwriters`);
          setUnderwriters(Array.isArray(underwritersRes.data) ? underwritersRes.data : []);
          break;
        default:
          break;
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      console.error("Error details:", error.response?.data);
      
      // ✅ Set empty arrays on error
      switch (activeTab) {
        case "quotes": setQuotes([]); break;
        case "selectOptions": setSelectOptions([]); break;
        case "baseRates": setBaseRates([]); break;
        case "countryRates": setCountryRates([]); break;
        case "firstLossRates": setFirstLossRates([]); break;
        case "underwriters": setUnderwriters([]); break;
      }
      
      showToast("Failed to fetch data", "error");
    } finally {
      setLoading(false);
    }
  };

  // ✅ FIXED: Export endpoints
  const handleExport = async () => {
    try {
      let endpoint = "";
      let filename = "";

      switch (activeTab) {
        case "selectOptions":
          endpoint = `${API_BASE_URL}/api/csv/export/select-options`;
          filename = "select_options.csv";
          break;
        case "baseRates":
          endpoint = `${API_BASE_URL}/api/csv/export/base-rates`;
          filename = "base_rates.csv";
          break;
        case "countryRates":
          endpoint = `${API_BASE_URL}/api/csv/export/country-rates`;
          filename = "country_rates.csv";
          break;
        case "firstLossRates":
          endpoint = `${API_BASE_URL}/api/csv/export/first-loss-rates`;
          filename = "first_loss_rates.csv";
          break;
        case "underwriters":
          endpoint = `${API_BASE_URL}/api/csv/export/underwriters`;
          filename = "underwriters.csv";
          break;
        default:
          showToast("Export not available for this tab", "error");
          return;
      }

      const response = await axios.get(endpoint, {
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();

      showToast("CSV exported successfully! ✅");
    } catch (error) {
      console.error("Export error:", error);
      showToast("Failed to export data", "error");
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  // ✅ FIXED: Import endpoints
  const handleFileChange = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    try {
      let endpoint = "";

      switch (activeTab) {
        case "selectOptions":
          endpoint = `${API_BASE_URL}/api/csv/import/select-options`;
          break;
        case "baseRates":
          endpoint = `${API_BASE_URL}/api/csv/import/base-rates`;
          break;
        case "countryRates":
          endpoint = `${API_BASE_URL}/api/csv/import/country-rates`;
          break;
        case "firstLossRates":
          endpoint = `${API_BASE_URL}/api/csv/import/first-loss-rates`;
          break;
        case "underwriters":
          endpoint = `${API_BASE_URL}/api/csv/import/underwriters`;
          break;
        default:
          showToast("Import not available for this tab", "error");
          return;
      }

      const formData = new FormData();
      formData.append('file', file);

      const response = await axios.post(endpoint, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      const result = response.data;
      
      if (result.success) {
        showToast(
          `Import complete! ✅ Added: ${result.added}, Updated: ${result.updated}${
            result.errors.length > 0 ? `, Errors: ${result.errors.length}` : ''
          }`
        );
        fetchData();
        
        if (activeTab === "selectOptions") {
          invalidateSelectOptionsCache();
        }
      } else {
        showToast("Import failed", "error");
      }
    } catch (error) {
      console.error("Import error:", error);
      showToast(error.response?.data?.error || "Failed to import data", "error");
    } finally {
      event.target.value = null;
    }
  };

  const handleAdd = (type) => {
    setModalType(type);
    setCurrentItem(null);
    setShowModal(true);
  };

  const handleEdit = (item, type) => {
    setModalType(type);
    setCurrentItem(item);
    setShowModal(true);
  };

  // ✅ FIXED: Delete endpoints
  const handleDelete = async (item, type) => {
    if (!window.confirm("Are you sure you want to delete this item?")) return;

    try {
      let endpoint = "";
      switch (type) {
        case "quote":
          endpoint = `${API_BASE_URL}/api/quotes/${item.id}`;
          break;
        case "selectOption":
          endpoint = `${API_BASE_URL}/api/csv/select-options/${item.category}/${item.value}`;
          break;
        case "baseRate":
          endpoint = `${API_BASE_URL}/api/csv/base-rates/${encodeURIComponent(item.OCCUPANCY_SECURITY)}/${encodeURIComponent(item.POLICY_WORDING)}`;
          break;
        case "countryRate":
          endpoint = `${API_BASE_URL}/api/csv/country-rates/${encodeURIComponent(item.COUNTRY)}`;
          break;
        case "firstLossRate":
          endpoint = `${API_BASE_URL}/api/csv/first-loss-rates/${item.PCT_TOTAL_INSURED_VALUE}`;
          break;
        case "underwriter":
          endpoint = `${API_BASE_URL}/api/csv/underwriters/${encodeURIComponent(item.regionalOffice)}/${encodeURIComponent(item.Name)}`;
          break;
        default:
          return;
      }

      await axios.delete(endpoint);
      showToast("Item deleted successfully ✅");
      fetchData();
      
      if (type === "selectOption") {
        invalidateSelectOptionsCache();
      }
    } catch (error) {
      console.error("Delete error:", error);
      showToast("Failed to delete item", "error");
    }
  };

  // ✅ FIXED: Save endpoints
  const handleSave = async (formData) => {
    try {
      let endpoint = "";
      let method = currentItem ? "put" : "post";
      
      switch (modalType) {
        case "selectOption":
          if (currentItem) {
            endpoint = `${API_BASE_URL}/api/csv/select-options/${currentItem.category}/${currentItem.value}`;
          } else {
            endpoint = `${API_BASE_URL}/api/csv/select-options`;
          }
          break;
        case "baseRate":
          if (currentItem) {
            endpoint = `${API_BASE_URL}/api/csv/base-rates/${encodeURIComponent(currentItem.OCCUPANCY_SECURITY)}/${encodeURIComponent(currentItem.POLICY_WORDING)}`;
          } else {
            endpoint = `${API_BASE_URL}/api/csv/base-rates`;
          }
          break;
        case "countryRate":
          if (currentItem) {
            endpoint = `${API_BASE_URL}/api/csv/country-rates/${encodeURIComponent(currentItem.COUNTRY)}`;
          } else {
            endpoint = `${API_BASE_URL}/api/csv/country-rates`;
          }
          break;
        case "firstLossRate":
          if (currentItem) {
            endpoint = `${API_BASE_URL}/api/csv/first-loss-rates/${currentItem.PCT_TOTAL_INSURED_VALUE}`;
          } else {
            endpoint = `${API_BASE_URL}/api/csv/first-loss-rates`;
          }
          break;
        case "underwriter":
          if (currentItem) {
            endpoint = `${API_BASE_URL}/api/csv/underwriters/${currentItem.regionalOffice}/${currentItem.Name}`;
          } else {
            endpoint = `${API_BASE_URL}/api/csv/underwriters`;
          }
          break;
        default:
          return;
      }

      await axios[method](endpoint, formData);
      showToast(currentItem ? "Item updated in CSV ✅" : "Item added to CSV ✅");
      setShowModal(false);
      fetchData();
      
      if (modalType === "selectOption") {
        invalidateSelectOptionsCache();
      }
    } catch (error) {
      console.error("Save error:", error);
      showToast(error.response?.data?.error || "Failed to save item", "error");
    }
  };

  // ✅ FIXED: Add safety check for filterData
  const filterData = (data) => {
    if (!Array.isArray(data)) return [];
    if (!searchTerm) return data;
    return data.filter((item) =>
      Object.values(item).some((val) =>
        String(val).toLowerCase().includes(searchTerm.toLowerCase())
      )
    );
  };


  const canImportExport = ["selectOptions", "baseRates", "countryRates", "firstLossRates"].includes(activeTab);

  return (
    <div className="admin-dashboard">
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      {toast && (
        <div className={`admin-toast admin-toast-${toast.type}`}>
          <span className="admin-toast-icon">
            {toast.type === "success" ? "✓" : "✕"}
          </span>
          <span className="admin-toast-message">{toast.message}</span>
        </div>
      )}

      <div className="admin-header">
        <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
          <img src="/arclogo2.png" alt="ARC Logo" style={{ height: "50px" }} />
          <h1>CSV File Manager</h1>
        </div>
        <div className="admin-header-buttons">

          <button
            onClick={() => setCurrentView("landing")}
            className="admin-btn admin-btn-secondary"
          >
            ← Back to Dashboard
          </button>
        </div>
      </div>

      <div className="admin-tabs">
        <button
          className={`admin-tab ${activeTab === "quotes" ? "active" : ""}`}
          onClick={() => setActiveTab("quotes")}
        >
          📋 Quotes
        </button>
        <button
          className={`admin-tab ${activeTab === "selectOptions" ? "active" : ""}`}
          onClick={() => setActiveTab("selectOptions")}
        >
          🎯 Select Options (CSV)
        </button>
        <button
          className={`admin-tab ${activeTab === "baseRates" ? "active" : ""}`}
          onClick={() => setActiveTab("baseRates")}
        >
          📊 Base Rates (CSV)
        </button>
        <button
          className={`admin-tab ${activeTab === "countryRates" ? "active" : ""}`}
          onClick={() => setActiveTab("countryRates")}
        >
          🌍 Country Rates (CSV)
        </button>
        <button
          className={`admin-tab ${activeTab === "firstLossRates" ? "active" : ""}`}
          onClick={() => setActiveTab("firstLossRates")}
        >
          📈 First Loss Scale (CSV)
        </button>
        <button
          className={`admin-tab ${activeTab === "underwriters" ? "active" : ""}`}
          onClick={() => setActiveTab("underwriters")}
        >
          👥 Underwriters (CSV)
        </button>
          


      </div>

      <div className="admin-content">
        {loading ? (
          <div className="admin-loading">
            <div className="admin-loading-spinner"></div>
            <p>Loading data...</p>
          </div>
        ) : (
          <>
            {activeTab === "quotes" && (
              <QuotesTab
                quotes={filterData(quotes)}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                onDelete={(item) => handleDelete(item, "quote")}
              />
            )}
            {activeTab === "selectOptions" && (
              <SelectOptionsTab
                options={filterData(selectOptions)}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                onAdd={() => handleAdd("selectOption")}
                onEdit={(item) => handleEdit(item, "selectOption")}
                onDelete={(item) => handleDelete(item, "selectOption")}
              />
            )}
            {activeTab === "baseRates" && (
              <BaseRatesTab
                rates={filterData(baseRates)}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                onAdd={() => handleAdd("baseRate")}
                onEdit={(item) => handleEdit(item, "baseRate")}
                onDelete={(item) => handleDelete(item, "baseRate")}
              />
            )}
            {activeTab === "countryRates" && (
              <CountryRatesTab
                rates={filterData(countryRates)}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                onAdd={() => handleAdd("countryRate")}
                onEdit={(item) => handleEdit(item, "countryRate")}
                onDelete={(item) => handleDelete(item, "countryRate")}
              />
            )}
            {activeTab === "firstLossRates" && (
              <FirstLossRatesTab
                rates={filterData(firstLossRates)}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                onAdd={() => handleAdd("firstLossRate")}
                onEdit={(item) => handleEdit(item, "firstLossRate")}
                onDelete={(item) => handleDelete(item, "firstLossRate")}
              />
            )}
            {activeTab === "underwriters" && (
              <UnderwritersTab
                underwriters={filterData(underwriters)}
                searchTerm={searchTerm}
                setSearchTerm={setSearchTerm}
                onAdd={() => handleAdd("underwriter")}
                onEdit={(item) => handleEdit(item, "underwriter")}
                onDelete={(item) => handleDelete(item, "underwriter")}
              />
            )}
          </>
        )}
      </div>

      {showModal && (
        <EditModal
          type={modalType}
          item={currentItem}
          onClose={() => setShowModal(false)}
          onSave={handleSave}
        />
      )}
    </div>
  );
};

// Tab components remain the same as in original...
// (Include all tab components: QuotesTab, SelectOptionsTab, BaseRatesTab, CountryRatesTab, FirstLossRatesTab, EditModal)

// ✅ FIXED: QuotesTab
const QuotesTab = ({ quotes, searchTerm, setSearchTerm, onDelete }) => {
  const safeQuotes = Array.isArray(quotes) ? quotes : [];
  
  return (
    <>
      <div className="admin-section-header">
        <h2>Manage Quotes ({safeQuotes.length})</h2>
      </div>
      <div className="admin-filters">
        <input
          type="text"
          className="admin-search-input"
          placeholder="Search quotes..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
      {safeQuotes.length === 0 ? (
        <div className="admin-empty-state">
          <div className="admin-empty-icon">📋</div>
          <p>No quotes found</p>
        </div>
      ) : (
        <div className="admin-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Insured</th>
                <th>Regional Office</th>
                <th>Premium</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {safeQuotes.map((quote) => (
                <tr key={quote.id}>
                  <td>{quote.reference_number}</td>
                  <td>{quote.insured}</td>
                  <td>{quote.regional_office}</td>
                  <td>${quote.calculated_premium?.toLocaleString() || "0"}</td>
                  <td>{new Date(quote.created_at).toLocaleDateString()}</td>
                  <td>
                    <div className="admin-action-buttons">
                      <button
                        className="admin-btn admin-btn-danger"
                        onClick={() => onDelete(quote)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
};

// ✅ FIXED: SelectOptionsTab
const SelectOptionsTab = ({ options, searchTerm, setSearchTerm, onAdd, onEdit, onDelete }) => {
  const safeOptions = Array.isArray(options) ? options : [];
  
  return (
    <>
      <div className="admin-section-header">
        <h2>Select Field Options - Managed in CSV ({safeOptions.length})</h2>
        <button className="admin-btn admin-btn-primary" onClick={onAdd}>
          + Add Option
        </button>
      </div>
      <div className="admin-filters">
        <input
          type="text"
          className="admin-search-input"
          placeholder="Search options..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
      {safeOptions.length === 0 ? (
        <div className="admin-empty-state">
          <div className="admin-empty-icon">🎯</div>
          <p>No options found. Use Export/Import to manage CSV file.</p>
          <button className="admin-btn admin-btn-primary" onClick={onAdd}>
            Add First Option
          </button>
        </div>
      ) : (
        <div className="admin-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Value</th>
                <th>Label</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {safeOptions.map((option, index) => (
                <tr key={`${option.category}-${option.value}-${index}`}>
                  <td>
                    <span className="admin-badge admin-badge-info">
                      {option.category}
                    </span>
                  </td>
                  <td>{option.value}</td>
                  <td>{option.label}</td>
                  <td>
                    <span
                      className={`admin-badge ${
                        option.active ? "admin-badge-success" : "admin-badge-warning"
                      }`}
                    >
                      {option.active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>
                    <div className="admin-action-buttons">
                      <button
                        className="admin-btn admin-btn-warning"
                        onClick={() => onEdit(option)}
                      >
                        Edit
                      </button>
                      <button
                        className="admin-btn admin-btn-danger"
                        onClick={() => onDelete(option)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
};

// ✅ FIXED: BaseRatesTab
const BaseRatesTab = ({ rates, searchTerm, setSearchTerm, onAdd, onEdit, onDelete }) => {
  const safeRates = Array.isArray(rates) ? rates : [];
  
  return (
    <>
      <div className="admin-section-header">
        <h2>Base Rate Table - Managed in CSV ({safeRates.length})</h2>
        <button className="admin-btn admin-btn-primary" onClick={onAdd}>
          + Add Rate
        </button>
      </div>
      <div className="admin-filters">
        <input
          type="text"
          className="admin-search-input"
          placeholder="Search rates..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
      {safeRates.length === 0 ? (
        <div className="admin-empty-state">
          <div className="admin-empty-icon">📊</div>
          <p>No base rates found</p>
          <button className="admin-btn admin-btn-primary" onClick={onAdd}>
            Add First Rate
          </button>
        </div>
      ) : (
        <div className="admin-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Occupancy-Security</th>
                <th>Policy Wording</th>
                <th>Base Rate</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {safeRates.map((rate, index) => (
                <tr key={`${rate.OCCUPANCY_SECURITY}-${rate.POLICY_WORDING}-${index}`}>
                  <td>{rate.OCCUPANCY_SECURITY}</td>
                  <td>{rate.POLICY_WORDING}</td>
                  <td>{rate.BASE_RATE}</td>
                  <td>
                    <div className="admin-action-buttons">
                      <button
                        className="admin-btn admin-btn-warning"
                        onClick={() => onEdit(rate)}
                      >
                        Edit
                      </button>
                      <button
                        className="admin-btn admin-btn-danger"
                        onClick={() => onDelete(rate)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
};

// ✅ FIXED: CountryRatesTab
const CountryRatesTab = ({ rates, searchTerm, setSearchTerm, onAdd, onEdit, onDelete }) => {
  const safeRates = Array.isArray(rates) ? rates : [];
  
  return (
    <>
      <div className="admin-section-header">
        <h2>Country Loading Factors - Managed in CSV ({safeRates.length})</h2>
        <button className="admin-btn admin-btn-primary" onClick={onAdd}>
          + Add Country
        </button>
      </div>
      <div className="admin-filters">
        <input
          type="text"
          className="admin-search-input"
          placeholder="Search countries..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
      {safeRates.length === 0 ? (
        <div className="admin-empty-state">
          <div className="admin-empty-icon">🌍</div>
          <p>No country rates found</p>
          <button className="admin-btn admin-btn-primary" onClick={onAdd}>
            Add First Country
          </button>
        </div>
      ) : (
        <div className="admin-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Country</th>
                <th>Loading Factor</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {safeRates.map((rate, index) => (
                <tr key={`${rate.COUNTRY}-${index}`}>
                  <td>{rate.COUNTRY}</td>
                  <td>{rate.BASE_RATE}</td>
                  <td>
                    <div className="admin-action-buttons">
                      <button
                        className="admin-btn admin-btn-warning"
                        onClick={() => onEdit(rate)}
                      >
                        Edit
                      </button>
                      <button
                        className="admin-btn admin-btn-danger"
                        onClick={() => onDelete(rate)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
};

// ✅ FIXED: FirstLossRatesTab
const FirstLossRatesTab = ({ rates, searchTerm, setSearchTerm, onAdd, onEdit, onDelete }) => {
  const safeRates = Array.isArray(rates) ? rates : [];
  
  return (
    <>
      <div className="admin-section-header">
        <h2>First Loss Scale - Managed in CSV ({safeRates.length})</h2>
        <button className="admin-btn admin-btn-primary" onClick={onAdd}>
          + Add Entry
        </button>
      </div>
      <div className="admin-filters">
        <input
          type="text"
          className="admin-search-input"
          placeholder="Search entries..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
      {safeRates.length === 0 ? (
        <div className="admin-empty-state">
          <div className="admin-empty-icon">📈</div>
          <p>No first loss rates found</p>
          <button className="admin-btn admin-btn-primary" onClick={onAdd}>
            Add First Entry
          </button>
        </div>
      ) : (
        <div className="admin-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>% Total Insured Value</th>
                <th>% Base Rate</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {safeRates.map((rate, index) => (
                <tr key={`${rate.PCT_TOTAL_INSURED_VALUE}-${index}`}>
                  <td>{rate.PCT_TOTAL_INSURED_VALUE}</td>
                  <td>{rate.PCT_BASE_RATE}%</td>
                  <td>
                    <div className="admin-action-buttons">
                      <button
                        className="admin-btn admin-btn-warning"
                        onClick={() => onEdit(rate)}
                      >
                        Edit
                      </button>
                      <button
                        className="admin-btn admin-btn-danger"
                        onClick={() => onDelete(rate)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
};

// ✅ FIXED: UnderwritersTab
const UnderwritersTab = ({ underwriters, searchTerm, setSearchTerm, onAdd, onEdit, onDelete }) => {
  const safeUnderwriters = Array.isArray(underwriters) ? underwriters : [];
  
  return (
    <>
      <div className="admin-section-header">
        <h2>Underwriters List - Managed in CSV ({safeUnderwriters.length})</h2>
        <button className="admin-btn admin-btn-primary" onClick={onAdd}>
          + Add Underwriter
        </button>
      </div>
      <div className="admin-filters">
        <input
          type="text"
          className="admin-search-input"
          placeholder="Search underwriters..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>
      {safeUnderwriters.length === 0 ? (
        <div className="admin-empty-state">
          <div className="admin-empty-icon">👥</div>
          <p>No underwriters found. Use Export/Import to manage CSV file.</p>
          <button className="admin-btn admin-btn-primary" onClick={onAdd}>
            Add First Underwriter
          </button>
        </div>
      ) : (
        <div className="admin-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Regional Office</th>
                <th>Name</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {safeUnderwriters.map((underwriter, index) => (
                <tr key={`${underwriter.regionalOffice}-${underwriter.Name}-${index}`}>
                  <td>
                    <span className="admin-badge admin-badge-info">
                      {underwriter.regionalOffice}
                    </span>
                  </td>
                  <td>{underwriter.Name}</td>
                  <td>
                    <div className="admin-action-buttons">
                      <button
                        className="admin-btn admin-btn-warning"
                        onClick={() => onEdit(underwriter)}
                      >
                        Edit
                      </button>
                      <button
                        className="admin-btn admin-btn-danger"
                        onClick={() => onDelete(underwriter)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
};
const EditModal = ({ type, item, onClose, onSave }) => {
  const [formData, setFormData] = useState(item || {});

  const handleChange = (e) => {
    const { name, value, type: inputType, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: inputType === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  const renderFields = () => {
    switch (type) {
      case "selectOption":
        return (
          <>
            <div className="admin-form-group">
              <label className="admin-form-label">Category *</label>
              <select
                name="category"
                className="admin-form-select"
                value={formData.category || ""}
                onChange={handleChange}
                required
              >
                <option value="">Select Category</option>
                <option value="regionalOffice">Regional Office</option>
                <option value="occupancy">Occupancy</option>
                <option value="security">Security</option>
                <option value="currency">Currency</option>
                <option value="uwStatus">UW Status</option>
                <option value="reinsuranceType">Reinsurance Type</option>
                <option value="boa">Basis of Acceptance</option>
                <option value="apw">Policy Wording</option>
                <option value="projectLocation">Project Location</option>
                <option value="countryRegion">Country</option>
              </select>
            </div>
            <div className="admin-form-group">
              <label className="admin-form-label">Value *</label>
              <input
                type="text"
                name="value"
                className="admin-form-input"
                value={formData.value || ""}
                onChange={handleChange}
                required
              />
            </div>
            <div className="admin-form-group">
              <label className="admin-form-label">Label *</label>
              <input
                type="text"
                name="label"
                className="admin-form-input"
                value={formData.label || ""}
                onChange={handleChange}
                required
              />
            </div>
            <div className="admin-form-group">
              <label style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <input
                  type="checkbox"
                  name="active"
                  checked={formData.active !== false}
                  onChange={handleChange}
                />
                <span className="admin-form-label" style={{ margin: 0 }}>Active</span>
              </label>
            </div>
          </>
        );

      case "baseRate":
        return (
          <>
            <div className="admin-form-group">
              <label className="admin-form-label">Occupancy-Security *</label>
              <input
                type="text"
                name="occupancy_security"
                className="admin-form-input"
                placeholder="e.g., airports-high-security"
                value={formData.occupancy_security || formData.OCCUPANCY_SECURITY || ""}
                onChange={handleChange}
                required
              />
            </div>
            <div className="admin-form-group">
              <label className="admin-form-label">Policy Wording *</label>
              <input
                type="text"
                name="policy_wording"
                className="admin-form-input"
                placeholder="e.g., LMA 3030"
                value={formData.policy_wording || formData.POLICY_WORDING || ""}
                onChange={handleChange}
                required
              />
            </div>
            <div className="admin-form-group">
              <label className="admin-form-label">Base Rate *</label>
              <input
                type="number"
                step="0.000001"
                name="base_rate"
                className="admin-form-input"
                value={formData.base_rate || formData.BASE_RATE || ""}
                onChange={handleChange}
                required
              />
            </div>
          </>
        );

      case "countryRate":
        return (
          <>
            <div className="admin-form-group">
              <label className="admin-form-label">Country *</label>
              <input
                type="text"
                name="country"
                className="admin-form-input"
                placeholder="e.g., Kenya"
                value={formData.country || formData.COUNTRY || ""}
                onChange={handleChange}
                required
              />
            </div>
            <div className="admin-form-group">
              <label className="admin-form-label">Loading Factor *</label>
              <input
                type="number"
                step="0.01"
                name="loading_factor"
                className="admin-form-input"
                value={formData.loading_factor || formData.BASE_RATE || ""}
                onChange={handleChange}
                required
              />
            </div>
          </>
        );

      case "firstLossRate":
        return (
          <>
            <div className="admin-form-group">
              <label className="admin-form-label">% Total Insured Value *</label>
              <input
                type="number"
                step="0.1"
                name="pct_insured"
                className="admin-form-input"
                value={formData.pct_insured || formData.PCT_TOTAL_INSURED_VALUE || ""}
                onChange={handleChange}
                required
              />
            </div>
            <div className="admin-form-group">
              <label className="admin-form-label">% Base Rate *</label>
              <input
                type="number"
                step="0.1"
                name="pct_base_rate"
                className="admin-form-input"
                value={formData.pct_base_rate || formData.PCT_BASE_RATE || ""}
                onChange={handleChange}
                required
              />
            </div>
          </>
        );

        case "underwriter":
          return (
            <>
              <div className="admin-form-group">
                <label className="admin-form-label">Regional Office *</label>
                <select
                  name="regionalOffice"
                  className="admin-form-select"
                  value={formData.regionalOffice || ""}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Regional Office</option>
                  <option value="abidjan">Abidjan</option>
                  <option value="cairo">Cairo</option>
                  <option value="nairobi">Nairobi</option>
                  <option value="head-office">Head Office</option>
                  <option value="mauritius">Mauritius</option>
                  <option value="casablanca">Casablanca</option>
                  <option value="waro">WARO</option>
                  <option value="arcsa">ARCSA</option>
                </select>
              </div>
              <div className="admin-form-group">
                <label className="admin-form-label">Name *</label>
                <input
                  type="text"
                  name="name"
                  className="admin-form-input"
                  value={formData.name || formData.Name || ""}
                  onChange={handleChange}
                  required
                />
              </div>
            </>
          );

              default:
                return null;
            }
          };

          return (
            <div className="admin-modal-overlay" onClick={onClose}>
              <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
                <div className="admin-modal-header">
                  <h3>{item ? "Edit" : "Add New"} {type.replace(/([A-Z])/g, " $1").trim()}</h3>
                  <button className="admin-modal-close" onClick={onClose}>
                    ×
                  </button>
                </div>

                <form onSubmit={handleSubmit}>
                  <div className="admin-modal-body">{renderFields()}</div>

                  <div className="admin-modal-footer">
                    <button
                      type="button"
                      className="admin-btn admin-btn-secondary"
                      onClick={onClose}
                    >
                      Cancel
                    </button>
                    <button type="submit" className="admin-btn admin-btn-primary">
                      {item ? "Update CSV" : "Add to CSV"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          );
          };

export default AdminDashboard;
