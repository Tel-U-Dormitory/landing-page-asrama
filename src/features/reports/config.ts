// Pengaduan baru tampil bila backend-nya tersambung dan kontak darurat sudah diisi.
// Tanpa keduanya, pelapor hanya menemui jalan buntu.
export function reportConfig(env: Record<string, string | undefined> = process.env) {
  const secret = env.REPORTS_SHARED_SECRET?.trim();
  const emergencyContact = env.REPORTS_EMERGENCY_CONTACT?.trim();
  return secret && emergencyContact ? { secret, emergencyContact } : undefined;
}
