import HistoryTable from "@/components/HistoryTable";

export default function HistoryPage() {
  return (
    <div className="space-y-4">
      <div className="text-center space-y-1 pt-4 pb-2">
        <h1 className="text-2xl font-semibold tracking-tight">Scan History</h1>
        <p className="text-sm text-zinc-500">Recent QR code scans and their results</p>
      </div>
      <HistoryTable />
    </div>
  );
}
