import { useEffect } from "react";
import { toast } from "react-toastify";

export const useReferralWatcher = (quoteData) => {

  // 1 — Occupancy warning
  useEffect(() => {
    const occ = quoteData?.occupancy?.label;
    if (!occ) return;

    const risky = ["Shopping Malls", "Religious Buildings"];

    if (risky.includes(occ)) {
      toast.warning(
        "The occupancy falls under the list of referral risks, please refer to Central Operations."
      );
    }
  }, [quoteData?.occupancy]);

    useEffect(() => {
    if (quoteData.miningRisk === "yes") {
      toast.warning(
        "The occupancy falls under the list of referral risks, please refer to Central Operations."
      );
    }
  }, [quoteData?.miningRisk]);
  
  

  // 2 — Government Asset warning
  useEffect(() => {
    if (quoteData.governmentAsset === "yes") {
      toast.warning(
        "This risk falls under the list of referral risks being a Government Asset."
      );
    }
  }, [quoteData?.governmentAsset]);

  // 3 — War Coverage warning
  useEffect(() => {
    if (quoteData.warCoverageRequired === "yes") {
      toast.warning(
        "War Coverage Required: This risk falls under the list of referral risks."
      );
    }
  }, [quoteData?.warCoverageRequired]);

  // 4 — Past PV Threat/Incident warning
  useEffect(() => {
    if (quoteData.pastThreats === "yes") {
      toast.warning(
        "This risk falls under the list of referral risks due to Past PV Threat/Incident."
      );
    }
  }, [quoteData?.pastThreats]);


};
