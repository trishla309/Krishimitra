'use client';

import { useTranslation } from '@/i18n/LanguageContext';

export default function FarmHeader() {
  const { t } = useTranslation();

  return (
    <div className="pb-6 border-b border-[#E0DDD0]">
      <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F2A20]">
        {t('farm.title')}
      </h1>
    </div>
  );
}

