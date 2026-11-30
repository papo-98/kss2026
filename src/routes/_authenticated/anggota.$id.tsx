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
  notFoundComponent: () => <p className="text-muted-foreground">Anggota tidak ditemukan.</p>,
  errorComponent: () => <p className="text-muted-foreground">Data gagal dimuat. Coba muat ulang halaman.</p>,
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

  if (!role.isAdmin || !member) return <p className="text-muted-foreground">Halaman ini khusus admin.</p>;
  const t = memberTotals(member.id, data);
  const deposits = data.deposits.filter((d) => d.member_id === id);
  const history = data.history.filter((h) => h.member_id === id).sort((a, b) => b.date.localeCompare(a.date));

  const rowActions = (table: TableName, fields: Field[], row: { id: string } & Record<string, unknown>) => (
    <div className="flex justify-end gap-1">
      <RecordDialog title="Ubah data" fields={fields} initial={row} onSubmit={save(table, {}, row.id)}
        trigger={<Button size="icon" variant="ghost" aria-label="Ubah"><Pencil className="size-3.5" /></Button>} />
      <ConfirmDelete onConfirm={() => del(table, row.id)} />
    </div>
  );

  return (
    <div className="space-y-8">
      <Link to="/dashboard" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Semua anggota</Link>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">Anggota #{String(member.code).padStart(2, "0")} · Login: {member.user_id ? member.username : "belum dibuat"}</p>
          <h1 className="truncate text-4xl">{member.name}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <RecordDialog title="Ubah anggota" fields={[{ name: "code", label: "Nomor anggota", type: "number", required: true }, { name: "name", label: "Nama", required: true }]}
            initial={member} onSubmit={save("members", {}, member.id)} trigger={<Button variant="outline" size="sm"><Pencil className="size-4" /> Ubah</Button>} />
          <RecordDialog title="Akun login anggota"
            fields={[{ name: "username", label: "Username", required: true }, { name: "password", label: "Kata sandi baru (min. 4)", type: "password", required: true }]}
            initial={{ username: member.username ?? member.name.toLowerCase().replace(/[^a-z0-9._-]/g, "") }}
            onSubmit={async (v) => {
              const r = await setLogin({ data: { memberId: member.id, username: String(v["username"]), password: String(v["password"]) } });
              if (!r.ok) throw new Error(r.error);
              await refresh();
            }}
            trigger={<Button variant="outline" size="sm"><KeyRound className="size-4" /> Atur login</Button>} />
          <ConfirmDelete label="Hapus anggota" onConfirm={async () => { await del("members", member.id); navigate({ to: "/dashboard" }); }} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Stat tone="primary" label="Sisa saldo" value={rupiah(t.saldoTersisa)} hint="Simpanan + deposit tahunan − sisa pokok pinjaman aktif" />
        <Stat label="Total simpanan" value={rupiah(t.simpanan)} />
        <Stat label="Wajib" value={rupiah(t.wajib)} hint={`Tabungan ${rupiah(t.tabungan)}`} />
        <Stat label="Deposit tahunan" value={rupiah(t.annualDeposit)} />
        <Stat label="Sisa pinjaman" value={rupiah(t.remaining)} hint={`${t.activeLoans.length} aktif`} />
      </div>

      <Tabs defaultValue="simpanan">
        <TabsList>
          <TabsTrigger value="simpanan">Simpanan</TabsTrigger>
          <TabsTrigger value="pinjaman">Pinjaman</TabsTrigger>
          <TabsTrigger value="deposit">Deposit tahunan</TabsTrigger>
          <TabsTrigger value="mutasi">Mutasi</TabsTrigger>
        </TabsList>

        <TabsContent value="simpanan" className="pt-4">
          <SavingsEditor memberId={member.id} savings={data.savings.filter((s) => s.member_id === id)} onSaved={refresh} />
        </TabsContent>

        <TabsContent value="pinjaman" className="space-y-4 pt-4">
          <RecordDialog title="Tambah pinjaman" fields={loanFields} initial={{ tenor_months: 1, loan_date: new Date().toISOString().slice(0, 10) }}
            onSubmit={save("loans", { member_id: id })} trigger={<Button size="sm"><Plus className="size-4" /> Tambah pinjaman</Button>} />
          {t.loans.length === 0 && <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">Belum ada pinjaman.</p>}
          {[...t.loans].sort((a, b) => Number(b.active) - Number(a.active)).map((l) => (
            <LoanCard key={l.id} loan={l}
              actions={<>
                <RecordDialog title="Catat angsuran" fields={paymentFields}
                  initial={{ pay_date: new Date().toISOString().slice(0, 10), pokok: Math.min(Math.round(l.installment), l.remaining), method: "Transfer" }}
                  onSubmit={save("loan_payments", { loan_id: l.id, member_id: id })}
                  trigger={<Button size="sm" variant="secondary"><Plus className="size-3.5" /> Angsuran</Button>} />
                <RecordDialog title="Ubah pinjaman" fields={loanFields} initial={l} onSubmit={save("loans", {}, l.id)}
                  trigger={<Button size="icon" variant="ghost" aria-label="Ubah pinjaman"><Pencil className="size-3.5" /></Button>} />
                <ConfirmDelete onConfirm={() => del("loans", l.id)} />
              </>}
              paymentActions={(p) => rowActions("loan_payments", paymentFields, p)}
            />
          ))}
        </TabsContent>

        <TabsContent value="deposit" className="space-y-4 pt-4">
          <RecordDialog title="Tambah deposit tahunan" fields={depositFields} initial={{ year: new Date().getFullYear() }}
            onSubmit={save("annual_deposits", { member_id: id })} trigger={<Button size="sm"><Plus className="size-4" /> Tambah deposit</Button>} />
          <SimpleTable head={["Tahun", "Tanggal", "Jumlah", "Status", "Pembayaran", ""]}
            rows={deposits.map((d) => [String(d.year), tanggal(d.paid_date), rupiah(Number(d.amount)), d.status ?? "—", d.method ?? "—", rowActions("annual_deposits", depositFields, d)])} />
        </TabsContent>

        <TabsContent value="mutasi" className="space-y-4 pt-4">
          <RecordDialog title="Tambah mutasi pinjaman" fields={historyFields} initial={{ date: new Date().toISOString().slice(0, 10) }}
            onSubmit={save("loan_history", { member_id: id })} trigger={<Button size="sm"><Plus className="size-4" /> Tambah mutasi</Button>} />
          <SimpleTable head={["Tanggal", "Jumlah", "Bunga", "Denda", "Keterangan", ""]}
            rows={history.map((h) => [tanggal(h.date), rupiah(Number(h.amount)), rupiah(Number(h.bunga)), rupiah(Number(h.denda)), h.note ?? "—", rowActions("loan_history", historyFields, h)])} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ConfirmDelete({ onConfirm, label }: { onConfirm: () => void | Promise<void>; label?: string }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        {label ? <Button variant="outline" size="sm" className="text-destructive"><Trash2 className="size-4" /> {label}</Button>
          : <Button size="icon" variant="ghost" aria-label="Hapus" className="text-destructive"><Trash2 className="size-3.5" /></Button>}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus data ini?</AlertDialogTitle>
          <AlertDialogDescription>Data yang dihapus tidak bisa dikembalikan.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction onClick={() => void onConfirm()}>Hapus</AlertDialogAction>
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
      <p className="text-sm text-muted-foreground">Ubah angka langsung di tabel lalu tekan Simpan pada baris tersebut. Total dan kas ikut berubah otomatis.</p>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
            <tr><th className="px-4 py-2 font-medium">Bulan</th><th className="px-2 py-2 font-medium">Tgl bayar</th><th className="px-2 py-2 font-medium">Wajib</th><th className="px-2 py-2 font-medium">Tabungan</th><th className="px-2 py-2 font-medium">Deposit</th><th className="px-2 py-2 font-medium">Metode</th><th /></tr>
          </thead>
          <tbody>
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
  const cell = "h-8 px-2";
  return (
    <tr className="border-t">
      <td className="px-4 py-1.5">{label}</td>
      <td className="px-2 py-1.5"><Input aria-label={`Tanggal ${label}`} type="date" className={cell} value={v.paid_date} onChange={(e) => setV({ ...v, paid_date: e.target.value })} /></td>
      <td className="px-2 py-1.5"><Input aria-label={`Wajib ${label}`} inputMode="numeric" className={cell} value={v.wajib} placeholder="0" onChange={(e) => setV({ ...v, wajib: e.target.value })} /></td>
      <td className="px-2 py-1.5"><Input aria-label={`Tabungan ${label}`} inputMode="numeric" className={cell} value={v.tabungan} placeholder="0" onChange={(e) => setV({ ...v, tabungan: e.target.value })} /></td>
      <td className="px-2 py-1.5"><Input aria-label={`Deposit ${label}`} inputMode="numeric" className={cell} value={v.deposit} placeholder="0" onChange={(e) => setV({ ...v, deposit: e.target.value })} /></td>
      <td className="px-2 py-1.5"><Input aria-label={`Metode ${label}`} className={cell} value={v.method} placeholder="Transfer" onChange={(e) => setV({ ...v, method: e.target.value })} /></td>
      <td className="px-2 py-1.5 text-right">
        <Button size="sm" variant={dirty ? "default" : "ghost"} disabled={!dirty || busy} onClick={save}>Simpan</Button>
      </td>
    </tr>
  );
}
