import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Text, TextInput, View } from "react-native";

import { authRequest, emailSignInAvailable } from "../auth/client";
import type { Account } from "../auth/client";
import { Action, ActionLink, Screen, styles } from "../ui/screen";

type Step =
  | { kind: "email" }
  | { kind: "code"; challengeId: string }
  | { kind: "account"; user: Account };

export default function SignIn() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const [step, setStep] = useState<Step>({ kind: "email" });
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(emailSignInAvailable);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!emailSignInAvailable) return;
    let active = true;
    void authRequest<{ user: Account | null }>("me")
      .then(({ user }) => { if (active && user) setStep({ kind: "account", user }); })
      .catch((failure: Error) => { if (active) setError(failure.message); })
      .finally(() => { if (active) setPending(false); });
    return () => { active = false; };
  }, []);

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
          setStep({ kind: "account", user });
          break;
        }
        case "account":
          await authRequest("logout");
          setStep({ kind: "email" });
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Попробуй ещё раз.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Screen>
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
          {error ? <Text accessibilityRole="alert" style={styles.body}>{error}</Text> : null}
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
      {step.kind === "account" && from === "welcome" ? (
        <ActionLink href="/home" label="Продолжить обучение" />
      ) : from === "welcome" ? (
        <ActionLink href="/welcome" label="К приветствию" />
      ) : (
        <ActionLink href="/profile" label="Вернуться в профиль" />
      )}
    </Screen>
  );
}
