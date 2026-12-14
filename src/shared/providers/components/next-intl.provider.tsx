"use client";

import { NextIntlClientProvider, type AbstractIntlMessages } from "next-intl";
import React from "react";

interface NextIntlProviderProps {
  children: React.ReactNode;
  locale?: string;
  messages?: AbstractIntlMessages;
}

export default function NextIntlProvider({
  children,
  locale,
  messages,
}: NextIntlProviderProps) {
  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      {children}
    </NextIntlClientProvider>
  );
}
