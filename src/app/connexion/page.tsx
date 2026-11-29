import type { Metadata } from "next";
import Link from "next/link";
import LoginForm from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Connexion · Meetune Club",
  description: "Connectez-vous à votre compte Meetune Club.",
};

export default function LoginPage() {
  return (
    <section className="mx-auto max-w-md px-4 py-10">
      <h1 className="text-3xl font-bold sm:text-4xl">Connexion</h1>
      <p className="mt-2 text-muted">Accédez à votre compte Meetune Club.</p>

      <div className="mt-8">
        <LoginForm />
      </div>

      <p className="mt-6 text-center text-muted">
        Pas encore de compte ?{" "}
        <Link
          href="/inscription"
          className="inline-flex min-h-11 items-center font-semibold text-violet-200 underline-offset-4 hover:underline"
        >
          Créer un compte
        </Link>
      </p>
    </section>
  );
}
