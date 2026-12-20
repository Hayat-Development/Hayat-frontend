import DonorShell from "../../components/donor/DonorShell";
import DonorRequestsSection from "../../components/donor/DonorRequestsSection";

export default function DonorRequestsPage() {
  return (
    <DonorShell title="طلبات الدم">
      <DonorRequestsSection />
    </DonorShell>
  );
}
