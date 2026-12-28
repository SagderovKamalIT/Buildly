import { Link, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { authRequest, emailSignInAvailable } from "../auth/client";
import type { Account } from "../auth/client";
import { beginCourseSelection, cancelCourseSelection, finishCourseSelection } from "../learning/course-entry";
import { radii, sizes, spacing, typography } from "../theme/tokens";
import { themedStyles } from "../theme/theme";
import { Action, Screen, useScreenStyles } from "../ui/screen";

type SessionStatus = { user: Account | null; emailEnabled?: boolean; yandexEnabled?: boolean; yandexLinked?: boolean };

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
  const local = useLocalStyles();
  const styles = useScreenStyles();
  const { from, yandex } = useLocalSearchParams<{ from?: string; yandex?: string }>();
  const router = useRouter();
  const afterRecommendation = from === "onboarding";
  const starting = from === "start" || from === "welcome" || afterRecommendation;
  const [step, setStep] = useState<Step>({ kind: "email" });
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(emailSignInAvailable);
  const [error, setError] = useState("");
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [yandexEnabled, setYandexEnabled] = useState(false);
  const [yandexLinked, setYandexLinked] = useState(false);
  const notice = yandex && Object.hasOwn(yandexMessages, yandex) && (yandex !== "linked" || yandexLinked)
    ? yandexMessages[yandex] : undefined;

  useEffect(() => {
    if (!emailSignInAvailable) return;
    let active = true;
    void authRequest<SessionStatus>("me")
      .then(({ user, emailEnabled, yandexEnabled, yandexLinked }) => {
        if (!active) return;
        setEmailEnabled(emailEnabled !== false);
        setYandexEnabled(Boolean(yandexEnabled));
        setYandexLinked(Boolean(yandexLinked));
        if (user) setStep({ kind: "account", user });
      })
      .catch((failure: Error) => { if (active) setError(failure.message); })
      .finally(() => { if (active) setPending(false); });
    return () => { active = false; };
  }, []);

  const resuming = step.kind === "account" && (starting || yandex === "signed-in");
  useEffect(() => {
    if (resuming) router.replace("/lessons");
  }, [resuming, router]);

  const canSubmit = !pending && (step.kind === "account" ||
    (step.kind === "code" ? code.length === 6 : emailEnabled && email.trim().length > 0));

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
          const { newAccount } = await authRequest<{ user: Account; newAccount?: boolean }>("verify-code", {
            challengeId: step.challengeId, code,
          });
          setCode("");
          if (newAccount) {
            beginCourseSelection();
            if (afterRecommendation) router.replace(finishCourseSelection());
            else router.replace({ pathname: "/onboarding", params: { from: "account" } });
          } else {
            cancelCourseSelection();
            router.replace("/lessons");
          }
          break;
        }
        case "account":
          await authRequest("logout");
          cancelCourseSelection();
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
        <View style={local.hero}>
          <Text style={local.brand}>Buildly</Text>
          <Image source={require("../../assets/home-mascot.png")} resizeMode="contain" style={local.mascot}
            accessible accessibilityLabel="Персонаж Buildly за ноутбуком" />
          <Text accessibilityRole="header" style={[styles.title, local.title]}>
            {step.kind === "account" && !resuming ? "Аккаунт" : "Вход по почте"}
          </Text>
        </View>
        {!emailSignInAvailable ? (
          <Text style={styles.body}>Вход доступен в веб-версии Buildly с сервером.</Text>
        ) : resuming ? (
          <Text accessibilityLiveRegion="polite" style={local.status}>Открываем уроки…</Text>
        ) : (
          <View style={[styles.card, local.form]}>
            {step.kind === "account" ? (
              <Text style={styles.body}>{step.user.email}</Text>
            ) : step.kind === "code" ? (
              <>
                <Text style={styles.body}>Введи шестизначный код из письма на {email.trim()}.</Text>
                <TextInput key="code" style={[styles.input, local.input]} accessibilityLabel="Код из письма"
                  placeholder="Код из письма" autoComplete="one-time-code" inputMode="numeric"
                  editable={!pending} value={code}
                  onChangeText={value => setCode(value.replace(/\D/gu, "").slice(0, 6))}
                  onSubmitEditing={() => void submit()} />
              </>
            ) : (
              <>
                <Text style={styles.body}>Введи почту, чтобы получить код для входа.</Text>
                <TextInput key="email" style={[styles.input, local.input]} accessibilityLabel="Электронная почта"
                  placeholder="Электронная почта" autoComplete="email" inputMode="email"
                  autoCapitalize="none" autoCorrect={false} maxLength={254} editable={!pending}
                  value={email} onChangeText={setEmail} onSubmitEditing={() => void submit()} />
              </>
            )}
            {!emailEnabled && step.kind === "email" && (
              <Text style={[styles.muted, local.status]}>Отправка кодов по почте ещё не настроена.</Text>
            )}
            {error || notice ? <Text accessibilityRole="alert" style={[styles.muted, local.status]}>{error || notice}</Text> : null}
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
        {!resuming && (afterRecommendation ? (
          <Pressable accessibilityRole="button" onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace("/onboarding");
          }}>
            <Text style={[styles.link, local.back]}>К выбору курса</Text>
          </Pressable>
        ) : (
          <Link href={starting ? "/welcome" : "/profile"} style={[styles.link, local.back]}>
            {starting ? "К приветствию" : "Вернуться в профиль"}
          </Link>
        ))}
      </View>
    </Screen>
  );
}

const useLocalStyles = themedStyles(colors => StyleSheet.create({
  content: { width: "100%", maxWidth: sizes.mobileFrameWidth, alignSelf: "center", gap: spacing.headerGap },
  hero: { alignItems: "center", gap: spacing.headerGap / 2 },
  brand: { ...typography.brand, color: colors.brand, textAlign: "center" },
  mascot: { width: "100%", maxWidth: sizes.mobileFrameWidth * 0.72, aspectRatio: 402 / 210 },
  title: { textAlign: "center" },
  form: { backgroundColor: colors.surface, borderColor: colors.outline, gap: spacing.headerGap },
  input: {
    borderWidth: 1, borderColor: colors.outline, borderRadius: radii.button,
    backgroundColor: colors.background, paddingHorizontal: spacing.headerGap,
  },
  status: { textAlign: "center", color: colors.text },
  back: { color: colors.textMuted },
}));
