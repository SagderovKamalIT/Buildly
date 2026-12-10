import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

import { authRequest, emailSignInAvailable } from "../auth/client";
import type { Account } from "../auth/client";
import { colors, sizes, spacing, typography } from "../theme/tokens";
import { Action, ActionLink, Screen, styles } from "../ui/screen";

type SessionStatus = { user: Account | null; yandexEnabled?: boolean; yandexLinked?: boolean };

const yandexMessages: Readonly<Record<string, string>> = {
  linked: "Яндекс ID подключён к твоему аккаунту.",
  unlinked: "Этот Яндекс ID ещё не подключён. Войди по почте и подключи его в аккаунте.",
  conflict: "Этот Яндекс ID или аккаунт Buildly уже связан с другим аккаунтом.",
  failed: "Не удалось выполнить вход через Яндекс ID. Попробуй снова.",
};

type Step =
  | { kind: "email" }
  | { kind: "code"; challengeId: string }
  | { kind: "account"; user: Account };

export default function SignIn() {
  const { from, yandex } = useLocalSearchParams<{ from?: string; yandex?: string }>();
  const router = useRouter();
  const starting = from === "start";
  const [step, setStep] = useState<Step>({ kind: "email" });
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(emailSignInAvailable);
  const [error, setError] = useState("");
  const [yandexEnabled, setYandexEnabled] = useState(false);
  const [yandexLinked, setYandexLinked] = useState(false);
  const notice = yandex && Object.hasOwn(yandexMessages, yandex) && (yandex !== "linked" || yandexLinked)
    ? yandexMessages[yandex] : undefined;

  useEffect(() => {
    if (!emailSignInAvailable) return;
    let active = true;
    void authRequest<SessionStatus>("me")
      .then(({ user, yandexEnabled, yandexLinked }) => {
        if (!active) return;
        setYandexEnabled(Boolean(yandexEnabled));
        setYandexLinked(Boolean(yandexLinked));
        if (user && starting) router.replace("/onboarding");
        else if (user) setStep({ kind: "account", user });
      })
      .catch((failure: Error) => { if (active) setError(failure.message); })
      .finally(() => { if (active) setPending(false); });
    return () => { active = false; };
  }, [router, starting]);

  const canSubmit = !pending && (step.kind === "account" ||
    (step.kind === "code" ? code.length === 6 : email.trim().length > 0));

  async function submit() {
    if (!canSubmit) return;
    setError("");
    setPending(true);
    try {
      switch (step.kind) {
        case "email": {
          const { challengeId } = await authRequest<{ challengeId: string }>("request-code", { email: email.trim() });
          setStep({ kind: "code", challengeId });
          break;
        }
        case "code": {
          const { user } = await authRequest<{ user: Account }>("verify-code", { challengeId: step.challengeId, code });
          setCode("");
          if (starting) {
            router.replace("/onboarding");
            break;
          }
          setStep({ kind: "account", user });
          if (yandexEnabled) {
            const status = await authRequest<SessionStatus>("me");
            setYandexLinked(Boolean(status.yandexLinked));
          }
          break;
        }
        case "account":
          await authRequest("logout");
          setYandexLinked(false);
          setStep({ kind: "email" });
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Попробуй ещё раз.");
    } finally {
      setPending(false);
    }
  }

  async function startYandex() {
    if (pending || typeof window === "undefined") return;
    setError("");
    setPending(true);
    try {
      const { authorizeUrl } = await authRequest<{ authorizeUrl: string }>("yandex/start", {
        mode: step.kind === "account" ? "link" : "sign-in",
      });
      const url = new URL(authorizeUrl);
      if (url.origin !== "https://oauth.yandex.ru" || url.pathname !== "/authorize") {
        throw new Error("Не удалось открыть Яндекс ID.");
      }
      window.location.assign(url.href);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Не удалось открыть Яндекс ID.");
      setPending(false);
    }
  }

  return (
    <Screen menu={!starting}>
      <View style={local.content}>
        {starting && <Text style={local.brand}>Buildly</Text>}
        <Text accessibilityRole="header" style={styles.title}>
          {step.kind === "account" ? "Аккаунт" : "Вход по почте"}
        </Text>
        {!emailSignInAvailable ? (
          <Text style={styles.body}>Вход доступен в веб-версии Buildly с сервером.</Text>
        ) : (
          <View style={styles.card}>
            {step.kind === "account" ? (
              <Text style={styles.body}>{step.user.email}</Text>
            ) : step.kind === "code" ? (
              <>
                <Text style={styles.body}>Введи шестизначный код из письма на {email.trim()}.</Text>
                <TextInput key="code" style={styles.input} accessibilityLabel="Код из письма"
                  placeholder="Код из письма" autoComplete="one-time-code" inputMode="numeric"
                  editable={!pending} value={code}
                  onChangeText={value => setCode(value.replace(/\D/gu, "").slice(0, 6))}
                  onSubmitEditing={() => void submit()} />
              </>
            ) : (
              <>
                <Text style={styles.body}>Отправим одноразовый код на твою почту.</Text>
                <TextInput key="email" style={styles.input} accessibilityLabel="Электронная почта"
                  placeholder="Электронная почта" autoComplete="email" inputMode="email"
                  autoCapitalize="none" autoCorrect={false} maxLength={254} editable={!pending}
                  value={email} onChangeText={setEmail} onSubmitEditing={() => void submit()} />
              </>
            )}
            {error || notice ? <Text accessibilityRole="alert" style={styles.body}>{error || notice}</Text> : null}
            {yandexEnabled && !starting && step.kind === "email" && (
              <Action label="Войти через Яндекс ID" disabled={pending} onPress={() => void startYandex()} />
            )}
            {yandexEnabled && step.kind === "account" && (
              yandexLinked ? (notice ? null : <Text style={styles.muted}>Яндекс ID подключён.</Text>) :
                <Action label="Подключить Яндекс ID" disabled={pending} onPress={() => void startYandex()} />
            )}
            <Action disabled={!canSubmit} onPress={() => void submit()} label={pending ? "Подожди…" :
              step.kind === "account" ? "Выйти" : step.kind === "code" ? "Войти" : "Получить код"} />
            {step.kind === "code" && (
              <Action label="Изменить почту или запросить новый код" disabled={pending} onPress={() => {
                setCode("");
                setError("");
                setStep({ kind: "email" });
              }} />
            )}
          </View>
        )}
        {step.kind === "account" && (from === "welcome" || yandex === "signed-in") ? (
          <ActionLink href="/home" label="Продолжить обучение" />
        ) : from === "welcome" || starting ? (
          <ActionLink href="/welcome" label="К приветствию" />
        ) : (
          <ActionLink href="/profile" label="Вернуться в профиль" />
        )}
      </View>
    </Screen>
  );
}

const local = StyleSheet.create({
  content: { width: "100%", maxWidth: sizes.mobileFrameWidth, alignSelf: "center", gap: spacing.headerGap },
  brand: { ...typography.brand, color: colors.brand, textAlign: "center" },
});
