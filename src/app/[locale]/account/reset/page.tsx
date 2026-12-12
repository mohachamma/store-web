import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Header } from "@/components/Header";
import { ResetPasswordForm } from "@/components/ResetPasswordForm";
import type { Locale } from "@/i18n/routing";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("account");
  return { title: t("resetTitle"), robots: { index: false } };
}

/** Opened from the password-reset email (the one-time session is in the address after "#"). */
export default async function ResetPasswordPage({ params }: { params: Promise<{ locale: Locale }> }) {
  setRequestLocale((await params).locale);
  return (
    <>
      <Header />
      <main>
        <ResetPasswordForm />
      </main>
    </>
  );
}
