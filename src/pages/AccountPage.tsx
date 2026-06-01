import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { authApi, preferencesApi, tagsApi } from "../shared/api/services";
import { useAuth } from "../shared/auth/AuthContext";
import { SectionHeading } from "../shared/components/SectionHeading";
import { useLocale } from "../shared/hooks/useLocale";
import type { PreferenceType } from "../shared/api/types";
import { localizeTag, localizeUserPreference } from "../shared/localization/entityLocalization";

export function AccountPage() {
  const { t, i18n } = useTranslation();
  const { session, signIn } = useAuth();
  const { sortText } = useLocale();
  const queryClient = useQueryClient();
  const [loginData, setLoginData] = useState({ email: "", password: "" });
  const [registerData, setRegisterData] = useState({ username: "", email: "", password: "" });
  const [preferenceTagId, setPreferenceTagId] = useState(0);
  const [preferenceType, setPreferenceType] = useState<PreferenceType>("Like");

  const tagsQuery = useQuery({ queryKey: ["tags"], queryFn: tagsApi.getAll });
  const preferencesQuery = useQuery({
    queryKey: ["preferences", session?.token],
    queryFn: () => preferencesApi.getMine(session!.token),
    enabled: Boolean(session?.token),
  });

  const loginMutation = useMutation({
    mutationFn: () => authApi.login(loginData.email, loginData.password),
    onSuccess: (response) => {
      signIn(response.token);
      void queryClient.invalidateQueries({ queryKey: ["preferences"] });
    },
  });

  const registerMutation = useMutation({
    mutationFn: () => authApi.register(registerData.username, registerData.email, registerData.password),
    onSuccess: (response) => {
      signIn(response.token);
      void queryClient.invalidateQueries({ queryKey: ["preferences"] });
    },
  });

  const createPreferenceMutation = useMutation({
    mutationFn: () =>
      preferencesApi.create(session!.token, {
        tagId: preferenceTagId,
        preferenceType: preferenceType === "Dislike" ? 1 : 0,
        markerColor: preferenceType === "Dislike" ? "#E7A4A4" : "#A8D5BA",
      }),
    onSuccess: () => {
      setPreferenceTagId(0);
      setPreferenceType("Like");
      void queryClient.invalidateQueries({ queryKey: ["preferences"] });
    },
  });

  const sortedPreferences = useMemo(
    () =>
      sortText(
        (preferencesQuery.data ?? []).map((preference) => localizeUserPreference(preference, i18n.language)),
        (preference) => preference.tagName ?? "",
      ),
    [i18n.language, preferencesQuery.data, sortText],
  );

  const handleLogin = (event: FormEvent) => {
    event.preventDefault();
    loginMutation.mutate();
  };

  const handleRegister = (event: FormEvent) => {
    event.preventDefault();
    registerMutation.mutate();
  };

  return (
    <div className="page">
      <SectionHeading title={t("account.title")} />

      {!session ? (
        <div className="two-column">
          <form className="card form-card" onSubmit={handleLogin}>
            <SectionHeading title={t("account.loginTitle")} />
            <label className="field">
              <span>{t("account.email")}</span>
              <input
                value={loginData.email}
                onChange={(event) => setLoginData((current) => ({ ...current, email: event.target.value }))}
              />
            </label>
            <label className="field">
              <span>{t("account.password")}</span>
              <input
                type="password"
                value={loginData.password}
                onChange={(event) => setLoginData((current) => ({ ...current, password: event.target.value }))}
              />
            </label>
            <button className="button" type="submit">
              {t("common.signIn")}
            </button>
          </form>

          <form className="card form-card" onSubmit={handleRegister}>
            <SectionHeading title={t("account.registerTitle")} />
            <label className="field">
              <span>{t("account.username")}</span>
              <input
                value={registerData.username}
                onChange={(event) => setRegisterData((current) => ({ ...current, username: event.target.value }))}
              />
            </label>
            <label className="field">
              <span>{t("account.email")}</span>
              <input
                value={registerData.email}
                onChange={(event) => setRegisterData((current) => ({ ...current, email: event.target.value }))}
              />
            </label>
            <label className="field">
              <span>{t("account.password")}</span>
              <input
                type="password"
                value={registerData.password}
                onChange={(event) => setRegisterData((current) => ({ ...current, password: event.target.value }))}
              />
            </label>
            <button className="button" type="submit">
              {t("common.register")}
            </button>
          </form>
        </div>
      ) : (
        <div className="stack">
          <section className="card">
            <SectionHeading title={t("account.preferencesTitle")} subtitle={`${t("account.signedInAs")} ${session.role ?? "User"}`} />
            <div className="inline-form">
              <select value={preferenceTagId} onChange={(event) => setPreferenceTagId(Number(event.target.value))}>
                <option value={0}>{t("account.selectTag")}</option>
                {tagsQuery.data?.map((tag) => {
                  const localizedTag = localizeTag(tag, i18n.language);
                  return (
                    <option key={tag.tagId ?? tag.name} value={tag.tagId ?? 0}>
                      {localizedTag.name}
                    </option>
                  );
                })}
              </select>
              <select
                aria-label={t("account.preferenceType")}
                value={preferenceType}
                onChange={(event) => setPreferenceType(event.target.value as PreferenceType)}
              >
                <option value="Like">{t("account.like")}</option>
                <option value="Dislike">{t("account.dislike")}</option>
              </select>
              <button className="button" onClick={() => createPreferenceMutation.mutate()} disabled={!preferenceTagId}>
                {t("common.save")}
              </button>
            </div>
            {sortedPreferences.length === 0 ? <p className="muted">{t("account.noPreferences")}</p> : null}
            <ul className="list">
              {sortedPreferences.map((preference) => (
                <li key={preference.userPreferencesId}>
                  <span>
                    {preference.tagName ?? `Tag #${preference.tagId}`} ·{" "}
                    {preference.preferenceType === "Dislike" ? t("account.dislike") : t("account.like")}
                  </span>
                  <button
                    className="button button-secondary"
                    onClick={() =>
                      void preferencesApi.delete(session.token, preference.userPreferencesId).then(() =>
                        queryClient.invalidateQueries({ queryKey: ["preferences"] }),
                      )
                    }
                  >
                    {t("common.delete")}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
