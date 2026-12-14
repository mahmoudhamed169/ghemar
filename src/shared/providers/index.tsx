"use client";

import React from "react";
import type { AbstractIntlMessages } from "next-intl";
import NextIntlProvider from "./components/next-intl.provider";
import ReactQueryProvider from "./components/react-query.prodvider";
import NextAuthProvider from "./components/next-auth-provider";
import RealtimeNotificationsProvider from "./components/realtime-notifications-provider";
import { Toaster } from "sonner";

interface ProvidersProps {
  children: React.ReactNode;
  locale?: string;
  messages?: AbstractIntlMessages;
}

export default function Providers({
  children,
  locale,
  messages,
}: ProvidersProps) {
  return (
    <NextIntlProvider locale={locale} messages={messages}>
      <ReactQueryProvider>
        {/* react query dev tools */}

        <NextAuthProvider>
          {/* <PushNotificationInit interests={["role-admin"]} /> */}

          <RealtimeNotificationsProvider>{children}</RealtimeNotificationsProvider>
          <Toaster position="top-center" richColors duration={3000} />
        </NextAuthProvider>
      </ReactQueryProvider>
    </NextIntlProvider>
  );
}
