import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, KeyRound, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteRow, kopQuery, roleQuery, saveRow, upsertSaving, type TableName } from "@/lib/data";
import { setMemberLogin } from "@/lib/accounts.functions";
import { MONTHS, memberTotals, rupiah, tanggal, type Saving } from "@/lib/koperasi";
import { RecordDialog, type Field } from "@/components/kop/RecordDialog";
import { LoanActions } from "@/components/kop/LoanActions";
import { LoanCard } from "@/components/kop/LoanCard";
import { SimpleTable, YearPicker } from "@/components/kop/MemberView";
import { Stat } from "@/components/kop/Stat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/_authenticated/anggota/$id")({
  head: () => ({
    meta: [
      { title: "Rincian anggota — Koperasi KSS" },
      { name: "description", content: "Kelola simpanan dan pinjaman anggota." },
      { property: "og:title", content: "Rincian anggota — Koperasi KSS" },
      { property: "og:description", content: "Kelola simpanan dan pinjaman anggota." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context, params }) => {
    const [, data] = await Promise.all([context.queryClient.ensureQueryData(roleQuery), context.queryClient.ensureQueryData(kopQuery)]);
    if (!data.members.some((m) => m.id === params.id)) throw notFound();
  },
  notFoundComponent: () => <p className="text-[#6C7E75]">Anggota tidak ditemukan.</p>,
  errorComponent: () => <p className="text-[#6C7E75]">Data gagal dimuat. Coba muat ulang halaman.</p>,
  component: MemberAdmin,
});

const loanFields: Field[] = [
  { name: "amount", label: "Nominal pinjaman", type: "number", required: true },
  { name: "tenor_months", label: "Tenor (bulan)", type: "number", required: true },
  { name: "loan_date", label: "Tanggal pinjam", type: "date" },
  { name: "start_date", label: "Mulai bayar", type: "date" },
  { name: "end_date", label: "Akhir bayar", type: "date" },
  { name: "note", label: "Catatan" },
];
const paymentFields: Field[] = [
  { name: "pay_date", label: "Tanggal bayar", type: "date", required: true },
  { name: "pokok", label: "Pokok", type: "number" },
  { name: "bunga", label: "Bunga", type: "number" },
  { name: "denda", label: "Denda", type: "number" },
  { name: "method", label: "Pembayaran (Tunai/Transfer)" },
  { name: "note", label: "Keterangan" },
];
const depositFields: Field[] = [
  { name: "year", label: "Tahun", type: "number", required: true },
  { name: "paid_date", label: "Tanggal", type: "date" },
  { name: "amount", label: "Jumlah", type: "number", required: true },
  { name: "status", label: "Status (mis. Lunas)" },
  { name: "method", label: "Pembayaran" },
];
const historyFields: Field[] = [
  { name: "date", label: "Tanggal", type: "date", required: true },
  { name: "amount", label: "Jumlah", type: "number" },
  { name: "bunga", label: "Bunga", type: "number" },
  { name: "denda", label: "Denda", type: "number" },
  { name: "note", label: "Keterangan" },
];

function MemberAdmin() {
  const { id } = Route.useParams();
  const { data: role } = useSuspenseQuery(roleQuery);
  const { data } = useSuspenseQuery(kopQuery);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const setLogin = useServerFn(setMemberLogin);
  const member = data.members.find((m) => m.id === id);
  const refresh = () => qc.invalidateQueries({ queryKey: ["koperasi"] });
  const save = (t: TableName, extra: Record<string, unknown>, rowId?: string) => async (v: Record<string, unknown>) => { await saveRow(t, { ...v, ...extra }, rowId); await refresh(); };
  const del = async (t: TableName, rowId: string) => { try { await deleteRow(t, rowId); toast.success("Dihapus"); await refresh(); } catch { toast.error("Gagal menghapus"); } };

  if (!role.isAdmin || !member) return <p className="text-[#6C7E75]">Halaman ini khusus admin.</p>;
  const t = memberTotals(member.id, data);
  const deposits = data.deposits.filter((d) => d.member_id === id);
  const history = data.history.filter((h) => h.member_id === id).sort((a, b) => b.date.localeCompare(a.date));

  const rowActions = (table: TableName, fields: Field[], row: { id: string } & Record<string, unknown>) => (
    <div className="flex justify-end gap-1">
      <RecordDialog
        title="Ubah data"
        fields={fields}
        initial={row}
        onSubmit={save(table, {}, row.id)}
        trigger={
          <Button size="icon" variant="ghost" aria-label="Ubah" className="size-8 rounded-[10px] border border-[#0B130F]/[0.08] bg-white text-[#051C12] hover:bg-[#072F1F] hover:text-white">
            <Pencil className="size-3.5" />
          </Button>
        }
      />
      <ConfirmDelete onConfirm={() => del(table, row.id)} />
    </div>
  );

  return (
    <div className="space-y-8">
      <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6C7E75] transition-colors hover:text-[#072F1F]">
        <ArrowLeft className="size-4" /> Semua anggota
      </Link>

      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div className="min-w-0">
          <p className="text-sm font-medium text-[#6C7E75]">
            Anggota #{String(member.code).padStart(2, "0")} · Login: {member.user_id ? member.username : "belum dibuat"}
          </p>
          <h1 className="truncate text-3xl font-extrabold text-[#0B130F] sm:text-4xl">{member.name}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <RecordDialog
            title="Ubah anggota"
            fields={[{ name: "code", label: "Nomor anggota", type: "number", required: true }, { name: "name", label: "Nama", required: true }, { name: "rekening", label: "Rekening" }]}
            initial={member}
            onSubmit={save("members", {}, member.id)}
            trigger={<Button variant="outline" size="sm" className="rounded-[12px] border-[#0B130F]/10 bg-white font-bold text-[#051C12] hover:bg-[#F8FAF9]"><Pencil className="size-4" /> Ubah</Button>}
          />
          <RecordDialog
            title="Akun login anggota"
            fields={[{ name: "username", label: "Username", required: true }, { name: "password", label: "Kata sandi baru (min. 4)", type: "password", required: true }]}
            initial={{ username: member.username ?? member.name.toLowerCase().replace(/[^a-z0-9._-]/g, "") }}
            onSubmit={async (v) => {
              const r = await setLogin({ data: { memberId: member.id, username: String(v["username"]), password: String(v["password"]) } });
              if (!r.ok) throw new Error(r.error);
              await refresh();
            }}
            trigger={<Button variant="outline" size="sm" className="rounded-[12px] border-[#0B130F]/10 bg-white font-bold text-[#051C12] hover:bg-[#F8FAF9]"><KeyRound className="size-4" /> Atur login</Button>}
          />
          <ConfirmDelete label="Hapus anggota" onConfirm={async () => { await del("members", member.id); navigate({ to: "/dashboard" }); }} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat tone="primary" label="Total simpanan" value={rupiah(t.simpanan)} />
        <Stat label="Wajib" value={rupiah(t.wajib)} hint={`Tabungan ${rupiah(t.tabungan)}`} />
        <Stat label="Deposit tahunan" value={rupiah(t.annualDeposit)} />
        <Stat label="Sisa pinjaman" value={rupiah(t.remaining)} hint={`${t.activeLoans.length} aktif`} />
      </div>

      <Tabs defaultValue="simpanan">
        <TabsList className="rounded-[14px] bg-[#E2E8DF]/70 p-1">
          <TabsTrigger value="simpanan" className="rounded-[10px] font-bold data-[state=active]:bg-[#072F1F] data-[state=active]:text-[#B4F105]">Simpanan</TabsTrigger>
          <TabsTrigger value="pinjaman" className="rounded-[10px] font-bold data-[state=active]:bg-[#072F1F] data-[state=active]:text-[#B4F105]">Pinjaman</TabsTrigger>
          <TabsTrigger value="deposit" className="rounded-[10px] font-bold data-[state=active]:bg-[#072F1F] data-[state=active]:text-[#B4F105]">Deposit tahunan</TabsTrigger>
          <TabsTrigger value="mutasi" className="rounded-[10px] font-bold data-[state=active]:bg-[#072F1F] data-[state=active]:text-[#B4F105]">Mutasi</TabsTrigger>
        </TabsList>

        <TabsContent value="simpanan" className="pt-4">
          <SavingsEditor memberId={member.id} savings={data.savings.filter((s) => s.member_id === id)} onSaved={refresh} />
        </TabsContent>

        <TabsContent value="pinjaman" className="space-y-4 pt-4">
          <RecordDialog
            title="Tambah pinjaman"
            fields={loanFields}
            initial={{ tenor_months: 1, loan_date: new Date().toISOString().slice(0, 10) }}
            onSubmit={save("loans", { member_id: id })}
            trigger={<Button size="sm" className="rounded-[12px] bg-[#072F1F] font-bold text-white hover:bg-[#051C12]"><Plus className="size-4" /> Tambah pinjaman</Button>}
          />
          {t.loans.length === 0 && (
            <p className="rounded-[18px] border border-dashed border-[#0B130F]/15 bg-white p-6 text-center text-sm font-medium text-[#6C7E75]">
              Belum ada pinjaman.
            </p>
          )}
          {[...t.loans].sort((a, b) => Number(b.active) - Number(a.active)).map((l) => (
            <LoanCard
              key={l.id}
              loan={l}
              isAdmin
              isDummy={Boolean(member.is_dummy)}
              actions={<LoanActions loan={l} member={member} />}
              paymentActions={(p) => rowActions("loan_payments", paymentFields, p)}
            />
          ))}
        </TabsContent>

        <TabsContent value="deposit" className="space-y-4 pt-4">
          <RecordDialog
            title="Tambah deposit tahunan"
            fields={depositFields}
            initial={{ year: new Date().getFullYear() }}
            onSubmit={save("annual_deposits", { member_id: id })}
            trigger={<Button size="sm" className="rounded-[12px] bg-[#072F1F] font-bold text-white hover:bg-[#051C12]"><Plus className="size-4" /> Tambah deposit</Button>}
          />
          <SimpleTable
            head={["Tahun", "Tanggal", "Jumlah", "Status", "Pembayaran", ""]}
            rows={deposits.map((d) => [String(d.year), tanggal(d.paid_date), rupiah(Number(d.amount)), d.status ?? "—", d.method ?? "—", rowActions("annual_deposits", depositFields, d)])}
          />
        </TabsContent>

        <TabsContent value="mutasi" className="space-y-4 pt-4">
          <RecordDialog
            title="Tambah mutasi pinjaman"
            fields={historyFields}
            initial={{ date: new Date().toISOString().slice(0, 10) }}
            onSubmit={save("loan_history", { member_id: id })}
            trigger={<Button size="sm" className="rounded-[12px] bg-[#072F1F] font-bold text-white hover:bg-[#051C12]"><Plus className="size-4" /> Tambah mutasi</Button>}
          />
          <SimpleTable
            head={["Tanggal", "Jumlah", "Bunga", "Denda", "Keterangan", ""]}
            rows={history.map((h) => [tanggal(h.date), rupiah(Number(h.amount)), rupiah(Number(h.bunga)), rupiah(Number(h.denda)), h.note ?? "—", rowActions("loan_history", historyFields, h)])}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ConfirmDelete({ onConfirm, label }: { onConfirm: () => void | Promise<void>; label?: string }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        {label ? (
          <Button variant="outline" size="sm" className="rounded-[12px] border-[#FEE2E2] bg-white font-bold text-[#EF4444] hover:bg-[#FEF2F2]">
            <Trash2 className="size-4" /> {label}
          </Button>
        ) : (
          <Button size="icon" variant="ghost" aria-label="Hapus" className="size-8 rounded-[10px] border border-[#0B130F]/[0.08] bg-white text-[#EF4444] hover:bg-[#EF4444] hover:text-white">
            <Trash2 className="size-3.5" />
          </Button>
        )}
      </AlertDialogTrigger>
      <AlertDialogContent className="rounded-[24px] border-[#E9EFEF]">
        <AlertDialogHeader>
          <AlertDialogTitle className="font-bold text-[#0B130F]">Hapus data ini?</AlertDialogTitle>
          <AlertDialogDescription className="text-[#6C7E75]">Data yang dihapus tidak bisa dikembalikan.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-[12px]">Batal</AlertDialogCancel>
          <AlertDialogAction className="rounded-[12px] bg-[#EF4444] font-bold hover:bg-[#dc2626]" onClick={() => void onConfirm()}>Hapus</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function SavingsEditor({ memberId, savings, onSaved }: { memberId: string; savings: Saving[]; onSaved: () => Promise<void> }) {
  const years = useMemo(() => {
    const ys = new Set(savings.map((s) => s.year));
    ys.add(new Date().getFullYear());
    ys.add(new Date().getFullYear() + 1);
    return [...ys].sort((a, b) => b - a);
  }, [savings]);
  const [year, setYear] = useState(new Date().getFullYear());
  const rows = savings.filter((s) => s.year === year);
  return (
    <div className="space-y-4">
      <YearPicker years={years} value={year} onChange={setYear} />
      <p className="text-sm font-medium text-[#6C7E75]">
        Ubah angka langsung di tabel lalu tekan Simpan pada baris tersebut. Total dan kas ikut berubah otomatis.
      </p>
      <div className="overflow-x-auto rounded-[18px] border border-[#0B130F]/[0.06] bg-white shadow-[0_2px_8px_rgba(11,19,15,0.02)]">
        <table className="w-full min-w-[760px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#0B130F]/[0.08] bg-[#F8FAF9] text-left text-xs font-bold tracking-[0.05em] text-[#6C7E75] uppercase">
              <th className="px-5 py-3.5 whitespace-nowrap">Bulan</th>
              <th className="px-2 py-3.5 whitespace-nowrap">Tgl bayar</th>
              <th className="px-2 py-3.5 whitespace-nowrap">Wajib</th>
              <th className="px-2 py-3.5 whitespace-nowrap">Tabungan</th>
              <th className="px-2 py-3.5 whitespace-nowrap">Deposit</th>
              <th className="px-2 py-3.5 whitespace-nowrap">Metode</th>
              <th />
            </tr>
          </thead>
          <tbody className="divide-y divide-[#0B130F]/[0.05]">
            {MONTHS.map((m, i) => (
              <SavingRow key={`${year}-${i}`} label={m} memberId={memberId} year={year} month={i + 1} row={rows.find((r) => r.month === i + 1)} onSaved={onSaved} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SavingRow({ label, memberId, year, month, row, onSaved }: { label: string; memberId: string; year: number; month: number; row: Saving | undefined; onSaved: () => Promise<void> }) {
  const init = () => ({ paid_date: row?.paid_date ?? "", wajib: String(row?.wajib ?? ""), tabungan: String(row?.tabungan ?? ""), deposit: String(row?.deposit ?? ""), method: row?.method ?? "" });
  const [v, setV] = useState(init);
  useEffect(() => setV(init()), [row]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = JSON.stringify(v) !== JSON.stringify(init());
  const [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true);
    try {
      await upsertSaving({ member_id: memberId, year, month, paid_date: v.paid_date || null, wajib: Number(v.wajib) || 0, tabungan: Number(v.tabungan) || 0, deposit: Number(v.deposit) || 0, method: v.method || null });
      await onSaved();
      toast.success(`${label} ${year} tersimpan`);
    } catch { toast.error("Gagal menyimpan"); } finally { setBusy(false); }
  }
  const cell = "h-9 rounded-[10px] border-[#0B130F]/10 bg-white px-2.5 text-sm font-medium focus-visible:border-[#072F1F] focus-visible:ring-2 focus-visible:ring-[#072F1F]/10";
  return (
    <tr className="transition-colors hover:bg-[#B4F105]/[0.04]">
      <td className="px-5 py-2 font-bold text-[#0B130F] whitespace-nowrap">{label}</td>
      <td className="px-2 py-2"><Input aria-label={`Tanggal ${label}`} type="date" className={cell} value={v.paid_date} onChange={(e) => setV({ ...v, paid_date: e.target.value })} /></td>
      <td className="px-2 py-2"><Input aria-label={`Wajib ${label}`} inputMode="numeric" className={cell} value={v.wajib} placeholder="0" onChange={(e) => setV({ ...v, wajib: e.target.value })} /></td>
      <td className="px-2 py-2"><Input aria-label={`Tabungan ${label}`} inputMode="numeric" className={cell} value={v.tabungan} placeholder="0" onChange={(e) => setV({ ...v, tabungan: e.target.value })} /></td>
      <td className="px-2 py-2"><Input aria-label={`Deposit ${label}`} inputMode="numeric" className={cell} value={v.deposit} placeholder="0" onChange={(e) => setV({ ...v, deposit: e.target.value })} /></td>
      <td className="px-2 py-2"><Input aria-label={`Metode ${label}`} className={cell} value={v.method} placeholder="Transfer" onChange={(e) => setV({ ...v, method: e.target.value })} /></td>
      <td className="px-3 py-2 text-right">
        <Button
          size="sm"
          variant={dirty ? "default" : "ghost"}
          disabled={!dirty || busy}
          onClick={save}
          className={dirty ? "rounded-[10px] bg-[#072F1F] font-bold text-[#B4F105] hover:bg-[#051C12]" : "rounded-[10px] text-[#6C7E75]"}
        >
          Simpan
        </Button>
      </td>
    </tr>
  );
}
