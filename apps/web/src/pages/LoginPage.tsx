import { normalizeRussianPhone } from "@localhand/shared";
import { Button } from "@localhand/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, KeyRound, Smartphone } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import {
  fieldControlClass,
  fieldDescribedBy,
  FormError,
  FormField,
} from "../components/FormField.js";
import { ApiError, requestCode, verifyCode } from "../lib/api.js";
import { authKeys, clearBuyerQueries, clearSellerQueries, useMeQuery } from "../lib/queries.js";

type Translate = ReturnType<typeof useTranslation>["t"];

const PHONE_PLACEHOLDER = "+7 ··· ···-··-··";

const SAFE_NEXT_ORIGIN = "http://local";
const BUYER_ORDER_PATH = /^\/orders\/[1-9]\d*\/?$/;

function isAllowedNextPath(pathname: string): boolean {
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return true;
  }
  if (pathname === "/checkout" || pathname === "/checkout/") {
    return true;
  }
  if (pathname === "/orders" || pathname === "/orders/") {
    return true;
  }
  return BUYER_ORDER_PATH.test(pathname);
}

/**
 * Only internal paths from the allowlist are accepted as a post-login
 * destination. Protocol-relative URLs, absolute URLs and anything outside
 * `/admin`, `/checkout`, `/orders` and `/orders/:id` fall back to `/admin`.
 * The allowlist also prevents a `/login?next=/login` redirect loop.
 */
export function safeNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/admin";
  }

  let url: URL;
  try {
    url = new URL(raw, SAFE_NEXT_ORIGIN);
  } catch {
    return "/admin";
  }

  if (url.origin !== SAFE_NEXT_ORIGIN || !isAllowedNextPath(url.pathname)) {
    return "/admin";
  }

  return `${url.pathname}${url.search}${url.hash}`;
}

function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length !== 11) {
    return phone;
  }
  return `+${digits.slice(0, 1)} ${digits.slice(1, 4)} ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9, 11)}`;
}

function authErrorMessage(error: unknown, kind: "request" | "verify", t: Translate): string {
  if (error instanceof ApiError) {
    if (error.status === 429) {
      return t("auth.error.rateLimited");
    }
    if (error.status === 400) {
      return kind === "request" ? t("auth.error.phoneInvalid") : t("auth.error.codeFormat");
    }
    if (error.status === 401) {
      return t("auth.error.codeInvalid");
    }
    if (error.status >= 500) {
      return t("auth.error.server");
    }
  }

  return kind === "request" ? t("auth.error.requestNetwork") : t("auth.error.verifyNetwork");
}

export function LoginPage() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const next = safeNext(searchParams.get("next"));
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const me = useMeQuery();
  const phoneHint = t("auth.phone.hint");
  const codeHint = t("auth.code.hint");

  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [sentPhone, setSentPhone] = useState("");
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const codeInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (step === "code") {
      codeInputRef.current?.focus();
    }
  }, [step]);

  const requestCodeMutation = useMutation({
    mutationFn: requestCode,
    onSuccess: (data, variables) => {
      setSentPhone(variables.phone);
      setDevCode(data.devCode ?? null);
      setCode("");
      setCodeError(null);
      setFormError(null);
      setStep("code");
    },
    onError: (error) => {
      const message = authErrorMessage(error, "request", t);
      if (error instanceof ApiError && error.status === 400) {
        setPhoneError(message);
        return;
      }
      setFormError(message);
    },
  });

  const verifyCodeMutation = useMutation({
    mutationFn: verifyCode,
    onSuccess: async (data) => {
      await Promise.all([clearSellerQueries(queryClient), clearBuyerQueries(queryClient)]);
      queryClient.setQueryData(authKeys.me, { user: data.user });
      void queryClient.invalidateQueries({ queryKey: authKeys.me });
      navigate(next, { replace: true });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 401) {
        setCodeError(authErrorMessage(error, "verify", t));
        return;
      }
      setFormError(authErrorMessage(error, "verify", t));
    },
  });

  if (me.isSuccess) {
    return <Navigate to={next} replace />;
  }

  function handlePhoneSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = normalizeRussianPhone(phone);
    if (!normalized) {
      setPhoneError(t("auth.error.phoneEmpty"));
      return;
    }
    setPhoneError(null);
    setFormError(null);
    requestCodeMutation.mutate({ phone: normalized });
  }

  function handleCodeSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setCodeError(t("auth.error.codeEmpty"));
      return;
    }
    setCodeError(null);
    setFormError(null);
    verifyCodeMutation.mutate({ phone: sentPhone, code });
  }

  function handleChangePhone() {
    setStep("phone");
    setDevCode(null);
    setCode("");
    setCodeError(null);
    setFormError(null);
  }

  function handleResend() {
    setCodeError(null);
    setFormError(null);
    requestCodeMutation.mutate({ phone: sentPhone });
  }

  const requestPending = requestCodeMutation.isPending;
  const verifyPending = verifyCodeMutation.isPending;

  return (
    <div className="min-h-dvh bg-paper text-ink lg:grid lg:grid-cols-2">
      <header className="flex min-h-16 items-center justify-between border-b-[3px] border-ink px-4 py-3 sm:px-6 lg:hidden">
        <Link to="/" className="font-display text-lg font-extrabold uppercase tracking-tight">
          Local Hand
        </Link>
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-2 font-mono text-[10px] uppercase tracking-wide underline decoration-[3px] underline-offset-4"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {t("common.toCatalog")}
        </Link>
      </header>

      <main className="flex flex-1 items-center px-4 py-10 sm:px-6 lg:justify-end lg:px-12 lg:py-16">
        <div className="w-full max-w-md">
          <Link
            to="/"
            className="hidden min-h-11 items-center gap-2 font-mono text-[10px] uppercase tracking-wide underline decoration-[3px] underline-offset-4 hover:text-accent-red-text lg:inline-flex"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            {t("common.toCatalog")}
          </Link>

          <p className="mt-8 font-mono text-[10px] uppercase tracking-[0.24em] text-accent-red-text lg:mt-12">
            Local Hand
          </p>
          <h1 className="mt-3 text-balance font-display text-4xl uppercase leading-[0.95] sm:text-5xl">
            {t("auth.title")}
          </h1>
          <p className="mt-4 max-w-sm text-pretty text-sm leading-relaxed sm:text-base">
            {t("auth.lead")}
          </p>

          {step === "phone" ? (
            <form noValidate onSubmit={handlePhoneSubmit} className="mt-8 space-y-5">
              <FormField
                id="login-phone"
                label={t("auth.phone.label")}
                hint={phoneHint}
                error={phoneError}
              >
                <input
                  id="login-phone"
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder={PHONE_PLACEHOLDER}
                  value={phone}
                  onChange={(event) => {
                    setPhone(event.target.value);
                    if (phoneError) {
                      setPhoneError(null);
                    }
                  }}
                  aria-invalid={phoneError ? true : undefined}
                  aria-describedby={fieldDescribedBy("login-phone", phoneHint, phoneError)}
                  className={fieldControlClass}
                />
              </FormField>

              <FormError message={formError} />

              <Button type="submit" size="lg" className="w-full" disabled={requestPending}>
                {requestPending ? t("auth.request.sending") : t("auth.request.submit")}
                <ArrowRight aria-hidden="true" className="size-5" />
              </Button>

              <p className="flex items-start gap-2 border-t-[3px] border-ink pt-4 font-mono text-[10px] uppercase leading-relaxed tracking-wide text-ink/60">
                <Smartphone aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                {t("auth.code.validity")}
              </p>
            </form>
          ) : (
            <div className="mt-8">
              <output className="block text-sm leading-relaxed">
                {t("auth.code.sentPrefix")}{" "}
                <strong className="font-mono font-semibold">{formatPhone(sentPhone)}</strong>
                {t("auth.code.sentSuffix")}
              </output>

              {devCode ? (
                <output className="mt-4 block border-[3px] border-ink bg-accent-orange/15 p-3">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.2em]">
                    {t("auth.dev.label")}
                  </span>
                  <span className="mt-1 block text-sm">
                    {t("auth.dev.code")}{" "}
                    <strong className="font-mono text-lg tracking-[0.2em]">{devCode}</strong>
                  </span>
                </output>
              ) : null}

              <form noValidate onSubmit={handleCodeSubmit} className="mt-6 space-y-5">
                <FormField
                  id="login-code"
                  label={t("auth.code.label")}
                  hint={codeHint}
                  error={codeError}
                >
                  <input
                    ref={codeInputRef}
                    id="login-code"
                    name="code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={code}
                    onChange={(event) => {
                      setCode(event.target.value.replace(/\D/g, "").slice(0, 6));
                      if (codeError) {
                        setCodeError(null);
                      }
                    }}
                    aria-invalid={codeError ? true : undefined}
                    aria-describedby={fieldDescribedBy("login-code", codeHint, codeError)}
                    className={`${fieldControlClass} font-mono text-lg tracking-[0.3em]`}
                  />
                </FormField>

                <FormError message={formError} />

                <Button type="submit" size="lg" className="w-full" disabled={verifyPending}>
                  {verifyPending ? t("auth.verify.pending") : t("auth.verify.submit")}
                  <ArrowRight aria-hidden="true" className="size-5" />
                </Button>

                <div className="flex flex-col gap-3 border-t-[3px] border-ink pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <button
                    type="button"
                    onClick={handleChangePhone}
                    className="inline-flex min-h-11 items-center justify-center gap-2 font-mono text-[10px] uppercase tracking-wide underline decoration-[3px] underline-offset-4 hover:text-accent-red-text"
                  >
                    <KeyRound aria-hidden="true" className="size-4" />
                    {t("auth.changePhone")}
                  </button>
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={requestPending}
                    className="inline-flex min-h-11 items-center justify-center font-mono text-[10px] uppercase tracking-wide underline decoration-[3px] underline-offset-4 hover:text-accent-red-text disabled:opacity-50"
                  >
                    {requestPending ? t("auth.request.sending") : t("auth.resend")}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </main>

      <aside className="hidden flex-col justify-between bg-inverse p-12 text-inverse-text lg:flex">
        <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-accent-orange">
          Local Hand / Seller
        </p>
        <div>
          <p className="text-balance font-display text-5xl font-extrabold uppercase leading-[0.92] xl:text-6xl">
            {t("auth.aside.title")}
          </p>
          <ul className="mt-10 space-y-4 border-t-[3px] border-inverse-text/40 pt-6 text-sm leading-relaxed text-inverse-text/85">
            <li className="flex gap-3">
              <span aria-hidden="true" className="font-mono text-accent-green">
                01
              </span>
              {t("auth.aside.point1")}
            </li>
            <li className="flex gap-3">
              <span aria-hidden="true" className="font-mono text-accent-green">
                02
              </span>
              {t("auth.aside.point2")}
            </li>
            <li className="flex gap-3">
              <span aria-hidden="true" className="font-mono text-accent-green">
                03
              </span>
              {t("auth.aside.point3")}
            </li>
          </ul>
        </div>
        <p className="font-mono text-[10px] uppercase tracking-wide text-inverse-text/50">© 2026</p>
      </aside>
    </div>
  );
}
