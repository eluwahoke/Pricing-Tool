// QuotePDF.jsx - FIXED VERSION

import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Image,
} from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: {
    padding: 30,
    fontSize: 10,
    fontFamily: "Helvetica",
  },
  logoContainer: {
    marginBottom: 15,
  },
  logo: {
    width: 100,
    height: 50,
    objectFit: "contain",
  },
  header: {
    marginBottom: 20,
    borderBottom: "2 solid #333",
    paddingBottom: 10,
  },
  mainTitle: {
    textAlign: "center",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 5,
  },
  title: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 12,
    marginBottom: 3,
  },
  section: {
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: "bold",
    marginBottom: 8,
    backgroundColor: "#f0f0f0",
    padding: 5,
  },
  row: {
    flexDirection: "row",
    marginBottom: 5,
  },
  label: {
    width: "40%",
    fontWeight: "bold",
  },
  value: {
    width: "60%",
  },
  listItem: {
    marginBottom: 4,
  },
  footer: {
    position: "absolute",
    bottom: 30,
    left: 30,
    right: 30,
    fontSize: 8,
    textAlign: "center",
  },
});

const QuotePDF = ({ quoteData }) => {
  console.log("📄 PDF Generation - Quote Data:", quoteData);
  
  // ✅ Extract currency safely
  const currency = quoteData.currency?.value || quoteData.currency?.label || "USD";

  // ✅ Helper to format currency with proper value extraction
  const formatCurrency = (amount, cur = currency) => {
    if (!amount || isNaN(amount)) return "N/A";
    return `${cur} ${Number(amount).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  // ✅ Helper to format dates
  const formatDate = (date) => {
    if (!date) return "N/A";
    return new Date(date).toLocaleDateString();
  };

  // ✅ FIXED: Get premium values from the correct locations
  const getPremiumValue = () => {
    // Priority order for finding the premium:
    // 1. Check if user selected adjusted premium
    const premiumSelection = quoteData.premiumSelection || quoteData.selection;
    
    if (premiumSelection === 'adjusted-premium' && quoteData.adjustedPremium) {
      console.log("Using adjusted premium:", quoteData.adjustedPremium);
      return quoteData.adjustedPremium;
    }
    
    // 2. Try calculatedPremium from quoteData
    if (quoteData.calculatedPremium) {
      console.log("Using calculatedPremium:", quoteData.calculatedPremium);
      return quoteData.calculatedPremium;
    }
    
    // 3. Try from premiumCalculations.final_premium
    if (quoteData.premiumCalculations?.final_premium) {
      console.log("Using premiumCalculations.final_premium:", quoteData.premiumCalculations.final_premium);
      return quoteData.premiumCalculations.final_premium;
    }
    
    // 4. Try grossPremium as fallback
    if (quoteData.grossPremium) {
      console.log("Using grossPremium:", quoteData.grossPremium);
      return quoteData.grossPremium;
    }
    
    console.warn("⚠️ No premium value found");
    return null;
  };

  // ✅ Get the actual premium value
  const finalPremium = getPremiumValue();
  
  // ✅ Get ARC Premium (with share applied)
  const getArcPremium = () => {
    const premium = finalPremium;
    const arcShare = quoteData.arcShare || 0;
    
    if (!premium) return null;
    
    // If adjusted premium was selected, use it directly
    if (quoteData.premiumSelection === 'adjusted-premium' && quoteData.adjustedPremium) {
      return quoteData.adjustedPremium;
    }
    
    // Otherwise calculate based on ARC share
    return premium * (arcShare / 100);
  };

  const arcPremium = getArcPremium();

  console.log("📊 PDF Premium Values:", {
    currency,
    finalPremium,
    arcPremium,
    arcShare: quoteData.arcShare,
    premiumSelection: quoteData.premiumSelection,
    adjustedPremium: quoteData.adjustedPremium
  });

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        
        {/* Logo at top left */}
        <View style={styles.logoContainer}>
          <Image src="/arclogo1.png" style={styles.logo} />
        </View>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.mainTitle}>REINSURANCE QUOTE</Text>
          <Text style={styles.mainTitle}>POLITICAL VIOLENCE AND TERRORISM INSURANCE</Text>

          <Text style={styles.subtitle}>
            Our Reference: {quoteData.referenceNo || quoteData.reference_number || "N/A"}
          </Text>
          <Text style={styles.subtitle}>Date: {formatDate(new Date())}</Text>
        </View>

        {/* Client Info */}
        <View style={styles.section}>
          <View style={styles.row}>
            <Text style={styles.label}>Type of Reinsurance:</Text>
            <Text style={styles.value}>
              {quoteData.reinsuranceType?.label ||
                quoteData.reinsuranceType?.value ||
                "Facultative Proportional"}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Scope Of Cover:</Text>
            <Text style={styles.value}>
              {quoteData.occupancy?.label || "N/A"} {quoteData.t3i || ""}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Original Insured:</Text>
            <Text style={styles.value}>
              {quoteData.insured || "N/A"}
            </Text>
          </View>
        </View>

        {/* Period */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>PERIOD OF COVER</Text>

          <View style={styles.row}>
            <Text style={styles.label}>Start Date:</Text>
            <Text style={styles.value}>{formatDate(quoteData.startDate)}</Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>End Date:</Text>
            <Text style={styles.value}>{formatDate(quoteData.endDate)}</Text>
          </View>
        </View>

        {/* Financials */}
        <View style={styles.section}>

          <View style={styles.row}>
            <Text style={styles.label}>Property Damage:</Text>
            <Text style={styles.value}>
              {formatCurrency(quoteData.propDamageLimit)}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Business Interruption:</Text>
            <Text style={styles.value}>
              {formatCurrency(quoteData.businessintLimit)}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Terrorism Limit Liability:</Text>
            <Text style={styles.value}>
              {formatCurrency(quoteData.terrorismLimit)}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Total Sum Insured:</Text>
            <Text style={styles.value}>
              {formatCurrency(quoteData.tsi || quoteData.totalSumInsured)}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Limit of Liability:</Text>
            <Text style={styles.value}>
              {formatCurrency(quoteData.lossLimit)}
            </Text>
          </View>

          {/* ✅ FIXED: Deductibles - Show only if they have values */}
          {quoteData.pdDeductible && (
            <View style={styles.row}>
              <Text style={styles.label}>Deductibles:</Text>
              <Text style={styles.value}>
                {formatCurrency(quoteData.pdDeductible)}
              </Text>
            </View>
          )}

          {quoteData.biDeductible && (
            <View style={styles.row}>
              <Text style={styles.label}>BI Deductible:</Text>
              <Text style={styles.value}>
                {quoteData.biDeductible} days
              </Text>
            </View>
          )}

          {quoteData.tplDeductible && (
            <View style={styles.row}>
              <Text style={styles.label}>TPL Deductible:</Text>
              <Text style={styles.value}>
                {formatCurrency(quoteData.tplDeductible)}
              </Text>
            </View>
          )}

          {/* ✅ FIXED: 100% Annual Premium */}
          <View style={styles.row}>
            <Text style={styles.label}>100% Annual Premium:</Text>
            <Text style={styles.value}>
              {finalPremium ? formatCurrency(finalPremium) : "N/A"}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Africa Re Share:</Text>
            <Text style={styles.value}>
              {quoteData.arcShare ? `${quoteData.arcShare}%` : "N/A"}
            </Text>
          </View>

          {/* ✅ FIXED: Africa Re Premium */}
          <View style={styles.row}>
            <Text style={styles.label}>Africa Re Premium:</Text>
            <Text style={styles.value}>
              {arcPremium ? formatCurrency(arcPremium) : "N/A"}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={styles.label}>Total Deductions:</Text>
            <Text style={styles.value}>
              {quoteData.ceedingCommission || quoteData.brokerage || quoteData.tax || quoteData.otherDeductions
                ? `Ceeding: ${quoteData.ceedingCommission || 0}%, Brokerage: ${quoteData.brokerage || 0}%, Tax: ${quoteData.tax || 0}%, Other: ${quoteData.otherDeductions || 0}%`
                : "N/A"}
            </Text>
          </View>

          {/* ✅ FIXED: ARC Liability */}
          <View style={styles.row}>
            <Text style={styles.label}>ARC Liability:</Text>
            <Text style={styles.value}>
              {quoteData.arcLiability 
                ? formatCurrency(quoteData.arcLiability)
                : quoteData.arcLiabilityUSD
                  ? `USD ${Number(quoteData.arcLiabilityUSD).toLocaleString()}`
                  : quoteData.premiumCalculations?.arc_liability_usd
                    ? `USD ${Number(quoteData.premiumCalculations.arc_liability_usd).toLocaleString()}`
                    : "N/A"
              }
            </Text>
          </View>

          {/* ✅ FIXED: Special Conditions - Only show if there are subjectivities */}
          {(quoteData.subjective1 || quoteData.subjective2 || quoteData.subjective3) && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                Special Conditions Applicable to this Quote:
              </Text>

              {quoteData.subjective1 && (
                <View style={styles.row}>
                  <Text style={styles.value}>• {quoteData.subjective1}</Text>
                </View>
              )}

              {quoteData.subjective2 && (
                <View style={styles.row}>
                  <Text style={styles.value}>• {quoteData.subjective2}</Text>
                </View>
              )}

              {quoteData.subjective3 && (
                <View style={styles.row}>
                  <Text style={styles.value}>• {quoteData.subjective3}</Text>
                </View>
              )}
            </View>
          )}
        </View>

        {/* Exclusions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Exclusions:</Text>

          {[
            "1. Aviation War",
            "2. Marine War",
            "3. Contingency",
            "4. Political Risk and Credit business written as such",
            "5. Kidnap and Ransom",
            "6. Embassies",
            "7. Police Stations",
            "8. Nuclear facilities and Nuclear energy risks",
            "9. Military Bases",
            "10. Animal laboratories",
            "11. Life Science Operations",
            "12. Waterborne risk",
            "13. Offshore risks",
            "14. Explosives and match factories and warehouses",
            "15. Fixed and rotor wing aircraft",
            "16. National Pools or other Pooling arrangements",
            "17. BI Indemnity Periods longer than 24 months",
            "18. Motor and Motor fleet on Facultative basis",
            "19. Fireworks factories and warehouses",
            "20. Contingent Business interruption",
            "21. Transmission, Distribution and Data Lines and Pylons",
            "22. Robbery & Theft",
            "23. Reputation or brand risk",
            "24. Russian or Belarussian owned risks",
            "25. Cancellation and abandonment",
            "26. Losses from Threats and Hoaxes",
            "27. Five Major Powers war exclusion",
            "28. Coal / tar sands power risks",
            "29. Seepage & Pollution",
            "30. Operators Extra Expense (Oil & Gas)",
            "31. Denial of Access & Loss of Attraction",
            "32. Clean-up after Chemical/Bio/Nuclear Terrorism",
            "33. DSU / Advance Loss of Profits (Construction BI)",
          ].map((item) => (
            <Text key={item} style={styles.listItem}>
              {item}
            </Text>
          ))}
        </View>

        {/* Comments */}
        {quoteData.comment && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>COMMENTS</Text>
            <Text>{quoteData.comment}</Text>
          </View>
        )}

        {/* Footer */}
        <View style={styles.footer}></View>
      </Page>
    </Document>
  );
};

export default QuotePDF;