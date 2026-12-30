import { reportWhatsAppUrl } from "@/features/reports/whatsapp";
import { FormIcon } from "./form-icon";
import styles from "./site.module.css";
export function EmergencyContact({ contact }: { contact: string }) {
  const href = reportWhatsAppUrl(contact);
  return <div className={styles.emergencyContact}>
    <span className={styles.contactNumber}>{contact}</span>
    {href && <a className={styles.whatsappButton} href={href} target="_blank" rel="noopener noreferrer"><FormIcon name="message" />Hubungi via WhatsApp<span className={styles.visuallyHidden}> (tab baru)</span></a>}
  </div>;
}
