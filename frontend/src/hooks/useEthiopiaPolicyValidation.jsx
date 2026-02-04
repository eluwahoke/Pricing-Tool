export const useEthiopiaPolicyValidation = () => {
  const validateEthiopiaPolicy = (country, policyWording, t3lOption) => {
    if (!country) return true;

    const countryLabel = country.label || "";

    // Ethiopia region check
    const ETHIOPIA_REGIONS = [
      "Ethiopia - Tigray / Amhara",
      "Ethiopia - Oromia / Afar",
      "Ethiopia - Other Regions"
    ];

    const isEthiopia = ETHIOPIA_REGIONS.includes(countryLabel);

    // Only validate if it's Ethiopia
    if (!isEthiopia) return true;

    // Extract policy wording
    const policy = policyWording?.value || policyWording?.label || "";

    // Allowed policies for Ethiopia
    const ALLOWED_POLICIES = ["AIG PTS", "AFB 1-6"];

    // Detect T3L
    const t3lValue = t3lOption?.value || "";
    const hasT3L =
      t3lValue && (
        t3lValue.toLowerCase().includes("t3l") ||
        t3lValue.toLowerCase().includes("terrorism")
      );

    // Show warning if T3L is selected
    if (hasT3L) {
      toast.warning(
        "⚠️ Treaty and facultative PVT cover for Ethiopia cannot include T3L coverage. Only AIG PTS and AFB 1-6 policies are allowed.",
        { autoClose: 4500 }
      );
      // Don't block - just warn
    }

    // If policy is not selected yet, no warning needed
    if (!policy) return true;

    // Check if selected policy is allowed
    const isPolicyAllowed = ALLOWED_POLICIES.includes(policy);

    if (!isPolicyAllowed) {
      toast.warning(
        "⚠️ Treaty and facultative PVT cover for Ethiopia is limited only to AIG PTS and AFB 1-6 for all risks accepted by Africa Re.",
        { autoClose: 4500 }
      );
      // Don't block - just warn
    }

    // Always return true - warnings only, no blocking
    return true;
  };

  return { validateEthiopiaPolicy };
};