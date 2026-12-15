import type { ModuleContent } from '@/types/blocks';

/**
 * Модуль 2: Сравни активы, секторы экономики и скрининг акций
 * 
 * Включает:
 * - 3 категории акций (Growth, Value, Dividend)
 * - Скринеры и параметры отбора из 7000+ инструментов США (Cap, Volume, RelVol, ATR, Float Short)
 * - 9 секторов экономики США и отраслевые ETF (XLF, XLK, XLI, XLE, XLB, XLV, XLU, XLY, XLP)
 * - Доходные Covered Call ETF (JEPI, JEPQ, SPYI, QQQI, DIVO)
 * - 5-минутный фундаментальный скрининг (Revenue Trend, Margin, Debt/EBITDA, P/E, PEG)
 * - Интерактивный виджет compare-stocks
 */
export const module2Content: ModuleContent = {
  moduleSlug: 'sravni-aktivy',
  topicSlug: 'osnovy-investirovaniya',
  blocks: [
    // --- 1. Введение ---
    {
      id: 'mod2-intro',
      type: 'theory',
      title: 'Классы активов: из чего строится мировой рынок',
      content: `
        <p>На фондовом рынке насчитывается более 7 000 публичных инструментов в США и десятки тысяч по всему миру. 
        Успешный инвестор не покупает «всё подряд», а чётко понимает природу каждого класса активов:</p>
        <ul>
          <li><strong>Акции (Equities)</strong> — долевые инструменты (право на часть бизнеса и его будущей прибыли). Обеспечивают максимальный долгосрочный рост капитала.</li>
          <li><strong>Облигации (Bonds)</strong> — долговые инструменты (договор займа с фиксированным купоном). Снижают волатильность портфеля и приносят регулярный денежный поток.</li>
          <li><strong>Биржевые фонды (ETF)</strong> — готовые корзины из сотен акций или облигаций, торгуемые как одна бумага.</li>
          <li><strong>Товарные активы и золото (Commodities / Gold)</strong> — защита от инфляции и обесценения фиатных валют.</li>
          <li><strong>Фонды денежного рынка (Money Market / Cash)</strong> — ликвидный резерв под безрисковый процент (4–5% годовых в USD).</li>
        </ul>
      `,
      highlight: 'В инвестициях нет идеального универсального инструмента: сбалансированный портфель комбинирует активы для баланса доходности и защиты.',
      footnote: 'Образовательный материал. Не является индивидуальной рекомендацией.',
    },

    // --- 2. Три категории акций ---
    {
      id: 'mod2-stocks-categories',
      type: 'theory',
      title: 'Три ключевые категории акций: Growth, Value, Dividend',
      content: `
        <p>По инвестиционной логике компании на американском рынке принято делить на три большие группы:</p>
        <div class="space-y-3 mt-2">
          <div class="p-3 rounded-lg border border-purple-500/30 bg-purple-500/5">
            <h4 class="font-bold text-purple-400">1. Акции роста (Growth Stocks)</h4>
            <p class="text-xs text-slate-300 mt-1">Компании, реинвестирующие практически всю операционную прибыль в агрессивное расширение бизнеса и R&D. Дивидендов либо нет, либо они символические (до 1%). Оценка по мультипликатору P/E часто превышает 35–60+.</p>
            <p class="text-xs text-slate-400 mt-1"><em>Примеры:</em> Apple (AAPL), NVIDIA (NVDA), Amazon (AMZN), Microsoft (MSFT).</p>
          </div>
          <div class="p-3 rounded-lg border border-blue-500/30 bg-blue-500/5">
            <h4 class="font-bold text-blue-400">2. Стоимостные акции (Value Stocks)</h4>
            <p class="text-xs text-slate-300 mt-1">Зрелый устойчивый бизнес, торгующийся ниже своей реальной фундаментальной стоимости (часто из-за временных циклических спадов). P/E обычно ниже среднерыночного (8–18). Фундамент стратегии Бенджамина Грэма и Уоррена Баффета.</p>
            <p class="text-xs text-slate-400 mt-1"><em>Примеры:</em> Berkshire Hathaway (BRK.B), Citigroup (C), Ford (F).</p>
          </div>
          <div class="p-3 rounded-lg border border-emerald-500/30 bg-emerald-500/5">
            <h4 class="font-bold text-emerald-400">3. Дивидендные акции и Аристократы (Dividend Aristocrats)</h4>
            <p class="text-xs text-slate-300 mt-1">Стабильные корпорации с предсказуемым денежным потоком, выплачивающие солидные дивиденды. «Дивидендные аристократы» — элитный клуб компаний США, непрерывно повышающих размер дивидендов более 25 лет подряд!</p>
            <p class="text-xs text-slate-400 mt-1"><em>Примеры:</em> Coca-Cola (KO, Баффет держит десятилетиями), Johnson & Johnson (JNJ, 60+ лет роста выплат), Realty Income (O, ежемесячный дивиденд).</p>
          </div>
        </div>
      `,
    },

    // --- 3. Скрининг акций: параметры выбора из 7000+ инструментов ---
    {
      id: 'mod2-screener-parameters',
      type: 'theory',
      title: 'Параметры акций и работа со скринерами',
      content: `
        <p>На американском рынке насчитывается свыше 7000 инструментов (из которых более 4500 — это обыкновенные акции). Для поиска нужных бумаг используют специализированные скринеры (Finviz, TradingView, Yahoo Finance). Все параметры делят на три группы:</p>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
          <div class="p-3 rounded-xl border border-slate-700 bg-slate-900/60">
            <h4 class="font-semibold text-emerald-400 text-sm">🌐 Основные параметры</h4>
            <ul class="text-xs text-slate-300 mt-2 space-y-1.5">
              <li><strong>Country:</strong> страна регистрации эмитента.</li>
              <li><strong>Exchange:</strong> биржа размещения (NYSE, NASDAQ).</li>
              <li><strong>Market Cap:</strong> капитализация компании (число акций × цену). Делится на Mega (>$200B), Large ($10B–$200B), Mid ($2B–$10B), Small ($300M–$2B).</li>
              <li><strong>Index:</strong> входит ли акция в индекс S&P 500, NASDAQ-100 или Russell 2000.</li>
              <li><strong>Average Volume:</strong> средний объём проторгованных акций в день за 3 месяца. Для ликвидности инвестору важен объём >1–2 млн акций/день.</li>
              <li><strong>Relative Volume:</strong> относительный объём текущей сессии к среднему за 14 дней. Значение >2.0 указывает на аномальный интерес рынка к акции.</li>
            </ul>
          </div>
          <div class="p-3 rounded-xl border border-slate-700 bg-slate-900/60">
            <h4 class="font-semibold text-blue-400 text-sm">📈 Технические параметры</h4>
            <ul class="text-xs text-slate-300 mt-2 space-y-1.5">
              <li><strong>Change:</strong> процентное изменение цены к закрытию вчерашней торговой сессии.</li>
              <li><strong>Change from Open:</strong> динамика цены внутри текущего дня от момента открытия звонка 9:30 EST.</li>
              <li><strong>Gap:</strong> величина утреннего разрыва цены открытия к предыдущему закрытию.</li>
              <li><strong>Average True Range (ATR):</strong> средний диапазон цен, который акция проходит внутри каждого торгового дня (в $). Высокий ATR означает высокую волатильность.</li>
            </ul>
          </div>
          <div class="p-3 rounded-xl border border-slate-700 bg-slate-900/60">
            <h4 class="font-semibold text-amber-400 text-sm">📊 Фундаментальные параметры</h4>
            <ul class="text-xs text-slate-300 mt-2 space-y-1.5">
              <li><strong>P/E:</strong> отношение текущей цены акции к прибыли на акцию за прошлый год (EPS).</li>
              <li><strong>Forward P/E:</strong> расчёт P/E на основе ожидаемой прогнозной прибыли следующего финансового года.</li>
              <li><strong>Float Short:</strong> процент акций компании в свободном обращении, которые проданы в шорт. Значение >15–20% говорит о высоком скептицизме рынка или возможности Short Squeeze.</li>
            </ul>
          </div>
        </div>
      `,
      highlight: 'Скринер позволяет за 30 секунд отфильтровать из 7000 акций только те, которые соответствуют вашим критериям капитализации, ликвидности и фундаментального здоровья.',
    },

    // --- 4. Все 11 Секторов экономики США и отраслевые ETF (GICS / SPDR) ---
    {
      id: 'mod2-sectors-us',
      type: 'theory',
      title: 'Секторы экономики США и отраслевые ETF (Все 11 фондов SPDR)',
      content: `
        <p><strong>Сектор</strong> — это объединение компаний со схожим профилем бизнеса. Зная сектор, вы сразу понимаете драйверы выручки компании. Провайдер State Street Global Advisors (SPDR) создал полную линейку из <strong>11 отраслевых ETF</strong>, охватывающую все секторы индекса S&P 500:</p>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5 mt-3 text-xs">
          <div class="p-2.5 rounded-lg border border-slate-800 bg-slate-900">
            <span class="font-bold text-emerald-400 font-mono">XLK</span> — <strong>Technology (Технологический)</strong>
            <p class="text-slate-400 mt-1">Один из крупнейших по капитализации секторов. Производители софта, облачные гиганты, чипмейкеры (Apple, Microsoft, NVIDIA).</p>
          </div>
          <div class="p-2.5 rounded-lg border border-slate-800 bg-slate-900">
            <span class="font-bold text-emerald-400 font-mono">XLC</span> — <strong>Communication Services (Коммуникации и медиа)</strong>
            <p class="text-slate-400 mt-1">Цифровая реклама, стриминг, видеоигры и телеком-операторы (Alphabet / Google, Meta Platforms, Netflix, Disney, Verizon).</p>
          </div>
          <div class="p-2.5 rounded-lg border border-slate-800 bg-slate-900">
            <span class="font-bold text-emerald-400 font-mono">XLF</span> — <strong>Financials (Финансовый)</strong>
            <p class="text-slate-400 mt-1">Банки, кредитные организации, платёжные системы, страховые и инвесткомпании (JPMorgan Chase, Visa, Berkshire Hathaway).</p>
          </div>
          <div class="p-2.5 rounded-lg border border-slate-800 bg-slate-900">
            <span class="font-bold text-emerald-400 font-mono">XLI</span> — <strong>Industrials (Промышленный)</strong>
            <p class="text-slate-400 mt-1">Тяжёлое машиностроение, авиастроение, оборона, логистика и грузоперевозки (Caterpillar, Boeing, Union Pacific, GE).</p>
          </div>
          <div class="p-2.5 rounded-lg border border-slate-800 bg-slate-900">
            <span class="font-bold text-emerald-400 font-mono">XLE</span> — <strong>Energy (Энергетический)</strong>
            <p class="text-slate-400 mt-1">Добыча нефти и газа, нефтепереработка, трубопроводы и буровое оборудование (ExxonMobil, Chevron, ConocoPhillips).</p>
          </div>
          <div class="p-2.5 rounded-lg border border-slate-800 bg-slate-900">
            <span class="font-bold text-emerald-400 font-mono">XLB</span> — <strong>Materials (Сырьё и материалы)</strong>
            <p class="text-slate-400 mt-1">Химикаты, сталь, медь, упаковка, промышленные газы и строительные материалы (Linde, Sherwin-Williams, Freeport).</p>
          </div>
          <div class="p-2.5 rounded-lg border border-slate-800 bg-slate-900">
            <span class="font-bold text-emerald-400 font-mono">XLV</span> — <strong>Healthcare (Здравоохранение)</strong>
            <p class="text-slate-400 mt-1">Фармацевтика, биотехнологии, медицинское оборудование и страховые сети (Eli Lilly, UnitedHealth, Johnson & Johnson).</p>
          </div>
          <div class="p-2.5 rounded-lg border border-slate-800 bg-slate-900">
            <span class="font-bold text-emerald-400 font-mono">XLU</span> — <strong>Utilities (Коммунальные услуги)</strong>
            <p class="text-slate-400 mt-1">Электросети, газоснабжение, водоканалы. Защитный сектор с высокими дивидендами, растущий вместе с энергозапросом ИИ (NextEra Energy).</p>
          </div>
          <div class="p-2.5 rounded-lg border border-slate-800 bg-slate-900">
            <span class="font-bold text-emerald-400 font-mono">XLY</span> — <strong>Consumer Discretionary (Потребительский циклический)</strong>
            <p class="text-slate-400 mt-1">Товары выборочного спроса: электромобили, онлайн-ритейл, туризм, рестораны (Amazon, Tesla, Home Depot, McDonald's).</p>
          </div>
          <div class="p-2.5 rounded-lg border border-slate-800 bg-slate-900">
            <span class="font-bold text-emerald-400 font-mono">XLP</span> — <strong>Consumer Staples (Потребительские товары первой необходимости)</strong>
            <p class="text-slate-400 mt-1">Продукты питания, напитки, бытовая химия. Устойчивы в любые кризисы и рецессии (Procter & Gamble, Coca-Cola, Walmart, Costco).</p>
          </div>
          <div class="p-2.5 rounded-lg border border-slate-800 bg-slate-900">
            <span class="font-bold text-emerald-400 font-mono">XLRE</span> — <strong>Real Estate (Недвижимость и REIT)</strong>
            <p class="text-slate-400 mt-1">Коммерческая недвижимость, склады e-commerce, дата-центры и вышки связи (Prologis, American Tower, Equinix) с регулярными дивидендами.</p>
          </div>
        </div>
      `,
      highlight: 'Секторальные ETF позволяют делать точечные ставки на рост целой отрасли (например, покупка XLK/XLC при буме ИИ, XLF при росте ставок или XLU/XLRE в защитной фазе) без риска банкротства отдельной компании.',
    },

    // --- 5. Доходные Covered Call ETF (JEPI, QQQI, SPYI) ---
    {
      id: 'mod2-income-etf',
      type: 'theory',
      title: 'Доходные ETF с опционными стратегиями: JEPI, JEPQ, SPYI, QQQI, DIVO',
      content: `
        <p>Отдельный популярный класс ETF зарабатывает не столько на росте котировок, сколько на регулярной <strong>продаже Call-опционов</strong> на базовый портфель (стратегия <em>Covered Call / Buy-Write</em>). Полученная опционная премия ежемесячно распределяется инвесторам в виде дивидендных выплат:</p>
        <div class="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-3 text-center">
          <div class="p-2 rounded bg-slate-800 border border-slate-700">
            <div class="font-mono text-emerald-400 font-bold">DIVO</div>
            <div class="text-xs text-slate-300">~4.8% год.</div>
            <div class="text-[10px] text-slate-500">Дивиденды + тактический Call</div>
          </div>
          <div class="p-2 rounded bg-slate-800 border border-slate-700">
            <div class="font-mono text-emerald-400 font-bold">JEPI</div>
            <div class="text-xs text-slate-300">~7–9% год.</div>
            <div class="text-[10px] text-slate-500">JPMorgan (S&P 500)</div>
          </div>
          <div class="p-2 rounded bg-slate-800 border border-slate-700">
            <div class="font-mono text-emerald-400 font-bold">JEPQ</div>
            <div class="text-xs text-slate-300">~10–11% год.</div>
            <div class="text-[10px] text-slate-500">JPMorgan (NASDAQ)</div>
          </div>
          <div class="p-2 rounded bg-slate-800 border border-slate-700">
            <div class="font-mono text-emerald-400 font-bold">SPYI</div>
            <div class="text-xs text-slate-300">~11–12% год.</div>
            <div class="text-[10px] text-slate-500">NEOS (SPX индексы)</div>
          </div>
          <div class="p-2 rounded bg-slate-800 border border-slate-700">
            <div class="font-mono text-emerald-400 font-bold">QQQI</div>
            <div class="text-xs text-slate-300">~13–14% год.</div>
            <div class="text-[10px] text-slate-500">NEOS (NDX индексы)</div>
          </div>
        </div>
        <p class="text-xs text-slate-400 mt-3 leading-relaxed">
          <strong>В чём компромисс?</strong> Это не «бесплатные деньги». Продавая Call-опцион, фонд отдаёт часть потенциала роста акций при бурном взлёте рынка в обмен на гарантированную премию. В затяжном боковике или умеренном росте эти ETF обгоняют обычный рынок, но в годы ралли (как 2023–2024) они отстают по общей доходности. Поэтому инвесторы держат их как сателлитную позицию (5–15% портфеля) для генерации пассивного денежного потока.
        </p>
      `,
      highlight: 'SPYI и QQQI продают опционы на индексы (SPX/NDX), сохраняя больше апсайда капитала, тогда как JEPI/JEPQ используют биржевые структурированные ноты (ELN).',
    },

    // --- 6. Экспресс-анализ бизнеса за 5 минут ---
    {
      id: 'mod2-quick-analysis',
      type: 'theory',
      title: 'Как быстро оценить компанию за 5 минут: чек-лист инвестора',
      content: `
        <p>Инвестирование — это покупка доли в реальном бизнесе. Чтобы не утонуть в сотнях страниц годовых отчётов 10-K, начните с 4 базовых фильтров:</p>
        <div class="space-y-2.5 mt-2">
          <div class="p-2.5 rounded-lg border border-slate-700 bg-slate-900/50">
            <div class="font-semibold text-slate-200 text-xs">1. Revenue Trend (Динамика выручки за 3–5 лет)</div>
            <p class="text-xs text-slate-400">Стабильный ежегодный рост выручки — верный признак востребованности продуктов компании. Если выручка падает два года подряд — бизнес теряет долю рынка.</p>
          </div>
          <div class="p-2.5 rounded-lg border border-slate-700 bg-slate-900/50">
            <div class="font-semibold text-slate-200 text-xs">2. Margins (Маржинальность бизнеса)</div>
            <p class="text-xs text-slate-400"><strong>Gross Margin (валовая маржа)</strong> и <strong>Operating Margin (операционная маржа)</strong> показывают ценовую силу компании. Растущая маржа означает, что компания может перекладывать инфляцию на клиентов.</p>
          </div>
          <div class="p-2.5 rounded-lg border border-slate-700 bg-slate-900/50">
            <div class="font-semibold text-slate-200 text-xs">3. Debt / EBITDA (Долговая нагрузка)</div>
            <p class="text-xs text-slate-400">Показывает, за сколько лет операционной прибыли компания полностью погасит весь чистый долг. Менее 2 — комфортно и безопасно. Выше 4 — опасная зона при высоких процентных ставках.</p>
          </div>
          <div class="p-2.5 rounded-lg border border-slate-700 bg-slate-900/50">
            <div class="font-semibold text-slate-200 text-xs">4. P/E и PEG (Справедливость рыночной оценки)</div>
            <p class="text-xs text-slate-400"><strong>PEG = (P/E) / Темп роста прибыли (%)</strong>. Если P/E = 30, но компания растёт на 30% в год, PEG = 1.0 (справедливая оценка). PEG < 1 указывает на потенциальную недооценку акции рынком относительно её темпов роста.</p>
          </div>
        </div>
      `,
      highlight: 'Если у компании одновременно падает выручка, сжимается маржа и растёт долг — это системный кризис бизнеса, даже если цена акции кажется дешёвой.',
    },

    // --- 6.5. Практика чтения отчётов 10-K (Income, Balance, Cash Flow + FCF) ---
    {
      id: 'mod2-financial-statements',
      type: 'theory',
      title: 'Как читать отчёт 10-K: три главные формы и свободный кэш (FCF)',
      content: `
        <p>Чтобы не просто смотреть на тикеры, а понимать финансовое здоровье бизнеса перед покупкой акции, инвестор проверяет три ключевые таблицы квартального (10-Q) или годового (10-K) отчёта:</p>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
          <div class="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5">
            <h4 class="font-bold text-emerald-400 text-xs mb-1">1. Income Statement (Прибыли)</h4>
            <p class="text-xs text-slate-300 leading-relaxed">
              Показывает выручку (<strong>Revenue</strong>), валовую прибыль (<strong>Gross Profit</strong>) и чистую прибыль (<strong>Net Income</strong>). Важно смотреть не на один квартал, а на рост маржинальности год к году (YoY).
            </p>
          </div>
          <div class="p-3 rounded-xl border border-cyan-500/30 bg-cyan-500/5">
            <h4 class="font-bold text-cyan-400 text-xs mb-1">2. Balance Sheet (Баланс)</h4>
            <p class="text-xs text-slate-300 leading-relaxed">
              Сравниваем кэш и эквиваленты (<strong>Cash & Equivalents</strong>) с общим долгом (<strong>Total Debt</strong>). Компании с чистым кэшем (Net Cash, как Apple или Alphabet) не боятся высоких ставок ФРС.
            </p>
          </div>
          <div class="p-3 rounded-xl border border-purple-500/30 bg-purple-500/5">
            <h4 class="font-bold text-purple-400 text-xs mb-1">3. Cash Flow (Денежный поток)</h4>
            <p class="text-xs text-slate-300 leading-relaxed">
              <strong>Золотая формула Баффетта:</strong> <code>FCF = Операционный поток (OCF) − Капзатраты (CapEx)</code>. Бухгалтерскую прибыль можно «подрисовать» амортизацией, а реальный свободный кэш (FCF) подделать невозможно.
            </p>
          </div>
        </div>
        <p class="text-xs text-slate-400 mt-3">💡 <strong>Применить на практике:</strong> После завершения этого модуля откройте раздел <strong>«Скринер & Отчёты 10-K»</strong> в личном кабинете, введите любой интересующий вас тикер (например, NVDA, AAPL, TSLA или AMD) и разберите его отчёт по всем трём формам.</p>
      `,
      highlight: 'Свободный денежный поток (FCF) — это живые деньги, из которых компания платит дивиденды, выкупает свои акции (Buyback) и строит новые заводы без кредитов.',
    },

    // --- 7. Интерактив: Сравнение акций ---
    {
      id: 'mod2-compare-stocks',
      type: 'interactive',
      title: 'Интерактивное сравнение акций по мультипликаторам',
      widgetKey: 'compare-stocks',
      instructions: 'Сравните ключевые бумаги американского рынка (AAPL, NVDA, KO, JNJ, BRK.B, SPY) по фундаментальным мультипликаторам P/E, PEG, Debt/EBITDA, дивидендной доходности и истории выручки.',
    },

    // --- 8. Квиз ---
    {
      id: 'mod2-quiz',
      type: 'quiz',
      title: 'Проверьте себя: оценка бизнеса',
      question: 'Компания торгуется с мультипликатором P/E = 20, при этом её прибыль растёт на 40% в год. Каков её коэффициент PEG и как его оценить?',
      options: [
        { id: 'a', text: 'PEG = 2.0 (акция сильно переоценена)', correct: false, explanation: 'PEG вычисляется как P/E делённый на темп роста: 20 / 40 = 0.5, а не 2.0.' },
        { id: 'b', text: 'PEG = 0.5 (акция привлекательна относительно скорости роста)', correct: true, explanation: 'Верно! PEG = 20 / 40 = 0.5. Значение ниже 1.0 указывает на то, что компания растёт быстрее, чем рынок закладывает в её цену.' },
        { id: 'c', text: 'PEG = 800 (критический риск)', correct: false, explanation: 'Вы перемножили показатели вместо деления.' },
        { id: 'd', text: 'PEG невозможно рассчитать для акций роста', correct: false, explanation: 'PEG был разработан Питером Линчем именно для оценки быстрорастущих компаний.' },
      ],
      hint: 'Формула PEG = P/E / Темп роста прибыли (%).',
    },

    // --- 9. Рефлексия ---
    {
      id: 'mod2-reflection',
      type: 'reflection',
      question: 'Какие секторы экономики США вызывают у вас наибольший интерес и доверие для долгосрочных инвестиций? Предпочитаете ли вы акции роста или дивидендный поток?',
      placeholder: 'Запишите свои соображения по секторам и стратегиям...',
    },

    // --- 10. Итоги модуля 2 ---
    {
      id: 'mod2-summary',
      type: 'summary',
      title: 'Итоги модуля 2',
      content: 'Вы научились ориентироваться в 7000+ инструментах рынка США, классифицировать акции по категориям, использовать параметры скринеров, различать 9 ключевых секторов экономики и оценивать бизнес по мультипликаторам P/E, PEG и долговой нагрузке.',
      keyPoints: [
        '3 типа акций: Growth (технологический рост), Value (стоимость со скидкой), Dividend (стабильный денежный поток)',
        'Скринер фильтрует рынок по Market Cap, Average Volume, ATR, P/E и Float Short',
        '9 секторов экономики США дают диверсификацию через ETF (XLK, XLF, XLI, XLE, XLV, XLP и др.)',
        'Доходные Covered Call ETF (JEPI, SPYI) платят 8–12% годовых в обмен на отсечение сверхроста',
        'Экспресс-анализ: Revenue Trend + Margins + Debt/EBITDA < 2 + PEG около 1 = крепкий бизнес',
      ],
      nextModuleSlug: 'risk-i-volatilnost',
    },
  ],
};
