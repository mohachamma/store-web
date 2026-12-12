import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ConfirmEmail } from "@/components/ConfirmEmail";
import { Header } from "@/components/Header";
import type { Locale } from "@/i18n/routing";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("account");
  return { title: t("confirmedTitle"), robots: { index: false } };
}

/** Opened from the "confirm your email" message sent at sign-up (the new session is in the address after "#"). */
export default async function ConfirmedPage({ params }: { params: Promise<{ locale: Locale }> }) {
  setRequestLocale((await params).locale);
  return (
    <>
      <Header />
      <main>
        <ConfirmEmail />
      </main>
    </>
  );
}
