import { ReferralTable } from "../components/molecule/referralTable/referralTable";
import DefaultLayout from "../layouts/defaultLayout";

export default function Referrals() {
  return (
    <DefaultLayout>
      <div className="text-[#212323] pl-10 pt-6 text-xl font-medium font-workSans my-2">
        Referral rewards
      </div>
      <p className="pl-10 pr-6 pb-3 text-sm text-gray-600 font-workSans">
        A customer or market rep earns 1GB of data once 5 people they referred
        have each placed a paid order. Approve a reward to credit the data to
        their phone number.
      </p>
      <ReferralTable />
    </DefaultLayout>
  );
}
