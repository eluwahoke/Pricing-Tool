import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { referralCountries } from "../constants/ConstantsValues";
import { exclusionCountries } from "../constants/ConstantsValues";


export const useReferralCountryCheck = (country) => {
  const [isReferral, setIsReferral] = useState(false);
  const [isExcluded, setIsExcluded] = useState(false);

  useEffect(() => {
    if (!country) return;

    const referral = referralCountries.includes(country);
    const excluded = exclusionCountries.includes(country);

    setIsReferral(referral);
    setIsExcluded(excluded);

    if (referral) {
      toast.warning(
        " This country falls under the referral list, please refer to Central Operations"
      );
    }

    if (excluded) {
      toast.error(
        " This country / region falls under the exclusion list, please refer to Central Operations"
      );
    }
  }, [country]);

  return { isReferral, isExcluded };
};






