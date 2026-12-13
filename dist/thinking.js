const thinkingData = {
  en2en: [
    // ==================== A2 (16) ====================
    {
      id: 't-en-1',
      level: 'A2',
      word: 'commute',
      part: 'noun',
      definition: 'The regular journey a person makes between home and work or school every day.',
      clue: 'Her morning ___ takes about forty minutes by train.',
      options: ['commute', 'vacation', 'detour', 'picnic'],
      noteRu: 'Обычно о ежедневной дороге на работу или учёбу. Часто: daily commute, long commute, morning commute.'
    },
    {
      id: 't-en-2',
      level: 'A2',
      word: 'receipt',
      part: 'noun',
      definition: 'A printed or digital slip showing that you have paid for goods or a service.',
      clue: 'Keep the ___ in case you need to return the jacket.',
      options: ['receipt', 'recipe', 'menu', 'coupon'],
      noteRu: 'Чек об оплате (буква p не читается). Не путать с recipe — кулинарный рецепт.'
    },
    {
      id: 't-en-3',
      level: 'A2',
      word: 'luggage',
      part: 'noun',
      definition: 'The bags and suitcases that you carry with you when you travel.',
      clue: 'Please leave your heavy ___ near the hotel desk while we check in.',
      options: ['luggage', 'furniture', 'clothing', 'equipment'],
      noteRu: 'Неисчисляемое существительное: нельзя сказать a luggage или luggages. Для одной сумки — a piece of luggage.'
    },
    {
      id: 't-en-4',
      level: 'A2',
      word: 'appointment',
      part: 'noun',
      definition: 'A planned time to meet someone, especially a doctor, dentist, or specialist.',
      clue: "I have a dental ___ at three o'clock, so I need to leave early.",
      options: ['appointment', 'invitation', 'celebration', 'competition'],
      noteRu: 'Запись на приём или деловая встреча по времени (make / book / cancel an appointment), не дружеская прогулка.'
    },
    {
      id: 't-en-5',
      level: 'A2',
      word: 'borrow',
      part: 'verb',
      definition: 'To take and use something that belongs to someone else with the plan to give it back.',
      clue: 'Could I ___ your umbrella until tomorrow morning?',
      options: ['borrow', 'lend', 'sell', 'deliver'],
      noteRu: 'Брать на время у кого-то (borrow from). Давать взаймы — lend (lend to).'
    },
    {
      id: 't-en-6',
      level: 'A2',
      word: 'recommend',
      part: 'verb',
      definition: 'To tell someone that a place, product, or idea is good and worth trying.',
      clue: 'Can you ___ a quiet cafe near the station?',
      options: ['recommend', 'refuse', 'complain', 'avoid'],
      noteRu: 'В английском после recommend не ставят to + человек: I recommend this cafe (а не recommend you to go).'
    },
    {
      id: 't-en-7',
      level: 'A2',
      word: 'arrange',
      part: 'verb',
      definition: 'To plan and organize an event, meeting, or set of details in advance.',
      clue: 'Let us ___ a quick call for Friday afternoon.',
      options: ['arrange', 'cancel', 'forget', 'ignore'],
      noteRu: 'Договориться и организовать (arrange a meeting, arrange transport). Ближе к «устроить по плану», чем просто «договориться».'
    },
    {
      id: 't-en-8',
      level: 'A2',
      word: 'afford',
      part: 'verb',
      definition: 'To have enough money or time to pay for or do something without difficulty.',
      clue: 'We cannot ___ a new car this year, so we will repair the old one.',
      options: ['afford', 'waste', 'spend', 'owe'],
      noteRu: 'Почти всегда используется с can / could / be able to: can afford something или can afford to do.'
    },
    {
      id: 't-en-9',
      level: 'A2',
      word: 'crowded',
      part: 'adj',
      definition: 'Full of too many people, leaving very little space to move comfortably.',
      clue: 'The subway is always ___ around six in the evening.',
      options: ['crowded', 'empty', 'peaceful', 'narrow'],
      noteRu: 'Именно «переполненный людьми» (a crowded bus, crowded streets). О вещах чаще говорят full или packed.'
    },
    {
      id: 't-en-10',
      level: 'A2',
      word: 'convenient',
      part: 'adj',
      definition: 'Easy to use, reach, or fit into your plans without causing trouble.',
      clue: 'Living five minutes from the market is very ___ for our family.',
      options: ['convenient', 'comfortable', 'expensive', 'ordinary'],
      noteRu: 'Удобный по расположению, времени или способу. Физически мягкий и уютный (кресло, обувь) — это comfortable.'
    },
    {
      id: 't-en-11',
      level: 'A2',
      word: 'polite',
      part: 'adj',
      definition: 'Showing good manners and respect toward other people in speech and actions.',
      clue: 'Even when he disagreed, his tone stayed calm and ___.',
      options: ['polite', 'rude', 'shy', 'strict'],
      noteRu: 'Вежливый, корректный (polite smile, polite request). Антоним — rude или impolite.'
    },
    {
      id: 't-en-12',
      level: 'A2',
      word: 'nearby',
      part: 'adv',
      definition: 'At a very short distance from the place you are talking about.',
      clue: 'You do not need a taxi; there is a pharmacy right ___.',
      options: ['nearby', 'abroad', 'upstairs', 'away'],
      noteRu: 'Рядом, поблизости без указания объекта. Если называете объект, нужен предлог near: near the station.'
    },
    {
      id: 't-en-13',
      level: 'A2',
      word: 'rarely',
      part: 'adv',
      definition: 'Not very often; happening only a small number of times.',
      clue: 'She ___ eats fast food because she enjoys cooking at home.',
      options: ['rarely', 'always', 'usually', 'lately'],
      noteRu: 'Уже несёт отрицательный смысл, поэтому не требует not: She rarely goes out (не She does not rarely).'
    },
    {
      id: 't-en-14',
      level: 'A2',
      word: 'pick up',
      part: 'phrasal',
      definition: 'To collect someone in a vehicle or grab an item you ordered or left somewhere.',
      clue: 'Could you ___ some milk on your way home from work?',
      options: ['pick up', 'give up', 'turn down', 'put away'],
      noteRu: 'Очень живой глагол: забрать человека на машине, заскочить за покупками или подхватить вещь.'
    },
    {
      id: 't-en-15',
      level: 'A2',
      word: 'look for',
      part: 'phrasal',
      definition: 'To try to find a person, object, or piece of information.',
      clue: 'Excuse me, I want to ___ a winter coat in a smaller size.',
      options: ['look for', 'look after', 'look up', 'look into'],
      noteRu: 'Искать что-то. Не путать с look after (присматривать за) и look up (искать слово в словаре или справочнике).'
    },
    {
      id: 't-en-16',
      level: 'A2',
      word: 'run out of',
      part: 'phrasal',
      definition: 'To use all of a supply so that none of it is left.',
      clue: 'We are about to ___ coffee, so let us add it to the shopping list.',
      options: ['run out of', 'get rid of', 'take care of', 'make fun of'],
      noteRu: 'Конструктивно описывает, что запас закончился у нас: We ran out of time — у нас кончилось время.'
    },

    // ==================== B1 (16) ====================
    {
      id: 't-en-17',
      level: 'B1',
      word: 'deadline',
      part: 'noun',
      definition: 'The latest date or time by which a task or project must be finished.',
      clue: 'If we work together today, we can meet the Friday ___.',
      options: ['deadline', 'schedule', 'headline', 'outline'],
      noteRu: 'Устойчивые связки: meet a deadline (уложиться в срок), miss a deadline (сорвать срок), tight deadline.'
    },
    {
      id: 't-en-18',
      level: 'B1',
      word: 'habit',
      part: 'noun',
      definition: 'Something you do regularly and almost automatically, often without thinking.',
      clue: 'Checking emails before breakfast is a hard ___ to break.',
      options: ['habit', 'hobby', 'custom', 'routine'],
      noteRu: 'Личная привычка (break a habit, get into the habit of). Hobby — увлечение для удовольствия; custom — традиция общества.'
    },
    {
      id: 't-en-19',
      level: 'B1',
      word: 'refund',
      part: 'noun',
      definition: 'Money paid back to a customer when a product is returned or a service is canceled.',
      clue: 'Because the train was canceled, every passenger received a full ___.',
      options: ['refund', 'discount', 'deposit', 'salary'],
      noteRu: 'Возврат денег за покупку или билет (ask for / get a full refund). Deposit — залог или предоплата.'
    },
    {
      id: 't-en-20',
      level: 'B1',
      word: 'impression',
      part: 'noun',
      definition: 'The feeling or opinion you form about a person or place when you first experience them.',
      clue: 'Her calm answers left a strong ___ on the whole interview panel.',
      options: ['impression', 'expression', 'permission', 'decision'],
      noteRu: 'Впечатление: make a good impression, give the impression that, under the impression that.'
    },
    {
      id: 't-en-21',
      level: 'B1',
      word: 'postpone',
      part: 'verb',
      definition: 'To delay an event or decision so that it happens at a later time.',
      clue: 'They decided to ___ the outdoor concert until next weekend because of the storm.',
      options: ['postpone', 'cancel', 'attend', 'shorten'],
      noteRu: 'Перенести на более поздний срок (в отличие от cancel — отменить совсем). Разговорный синоним — put off.'
    },
    {
      id: 't-en-22',
      level: 'B1',
      word: 'hesitate',
      part: 'verb',
      definition: 'To pause briefly before acting or speaking because you feel uncertain or nervous.',
      clue: 'Please do not ___ to message me if anything in the guide is unclear.',
      options: ['hesitate', 'rush', 'insist', 'pretend'],
      noteRu: 'Колебаться, медлить в нерешительности. Очень частая вежливая формула: Do not hesitate to ask.'
    },
    {
      id: 't-en-23',
      level: 'B1',
      word: 'clarify',
      part: 'verb',
      definition: 'To make an idea or instruction easier to understand by giving more detail.',
      clue: 'Could you ___ whether the price includes delivery?',
      options: ['clarify', 'confuse', 'assume', 'predict'],
      noteRu: 'Прояснить, уточнить без оттенка претензии. В деловой речи звучит мягче, чем explain.'
    },
    {
      id: 't-en-24',
      level: 'B1',
      word: 'persuade',
      part: 'verb',
      definition: 'To make someone agree to do or believe something by giving good reasons.',
      clue: 'It took an hour to ___ my brother to join us for the hike.',
      options: ['persuade', 'force', 'warn', 'forbid'],
      noteRu: 'Убедить сделать что-то (persuade someone to do). В отличие от convince, чаще ведёт именно к действию.'
    },
    {
      id: 't-en-25',
      level: 'B1',
      word: 'reliable',
      part: 'adj',
      definition: 'Able to be trusted to work well or do what is promised every time.',
      clue: 'We need a ___ internet connection before we start the live demo.',
      options: ['reliable', 'reasonable', 'flexible', 'curious'],
      noteRu: 'Надёжный — и о человеке, и о технике или источнике данных (a reliable source, a reliable car).'
    },
    {
      id: 't-en-26',
      level: 'B1',
      word: 'exhausted',
      part: 'adj',
      definition: 'Extremely tired with almost no physical or mental energy left.',
      clue: 'After flying overnight with two transfers, I felt completely ___.',
      options: ['exhausted', 'bored', 'relaxed', 'annoyed'],
      noteRu: 'Сильнее, чем tired: «выжатый как лимон». С ним используют completely / utterly, а не very.'
    },
    {
      id: 't-en-27',
      level: 'B1',
      word: 'awkward',
      part: 'adj',
      definition: 'Causing embarrassment or social discomfort; not smooth or natural.',
      clue: 'There was an ___ silence after nobody remembered his name.',
      options: ['awkward', 'cheerful', 'eager', 'fluent'],
      noteRu: 'Неловкий, неуютный в общении (awkward silence, awkward moment) или неуклюжий в движении.'
    },
    {
      id: 't-en-28',
      level: 'B1',
      word: 'eventually',
      part: 'adv',
      definition: 'In the end, especially after a long wait, effort, or series of delays.',
      clue: 'We got lost twice, but we ___ found the tiny bakery in the alley.',
      options: ['eventually', 'suddenly', 'immediately', 'barely'],
      noteRu: 'Ложный друг переводчика: значит «в конечном счёте, в итоге», а не «возможно» или «эвентуально».'
    },
    {
      id: 't-en-29',
      level: 'B1',
      word: 'barely',
      part: 'adv',
      definition: 'Only just; by the smallest possible margin, almost not at all.',
      clue: 'The music was so loud that I could ___ hear what you said.',
      options: ['barely', 'clearly', 'easily', 'deeply'],
      noteRu: 'Еле-еле, едва. Уже содержит отрицание, поэтому сочетается с утвердительным глаголом: I can barely see.'
    },
    {
      id: 't-en-30',
      level: 'B1',
      word: 'figure out',
      part: 'phrasal',
      definition: 'To understand a problem or find the answer to something through thinking.',
      clue: 'Give me five minutes to ___ why this spreadsheet formula broke.',
      options: ['figure out', 'carry out', 'point out', 'check out'],
      noteRu: 'Разобраться, сообразить, найти решение. Одно из самых частых разговорных выражений вместо solve / understand.'
    },
    {
      id: 't-en-31',
      level: 'B1',
      word: 'bring up',
      part: 'phrasal',
      definition: 'To introduce a particular subject into a conversation or meeting.',
      clue: 'I did not want to ___ money while everyone was celebrating.',
      options: ['bring up', 'give up', 'save up', 'clean up'],
      noteRu: 'Поднять тему в разговоре. Второе значение — воспитывать ребёнка (be brought up).'
    },
    {
      id: 't-en-32',
      level: 'B1',
      word: 'turn down',
      part: 'phrasal',
      definition: 'To politely refuse an offer, invitation, or request.',
      clue: 'She had to ___ the job offer because it required moving overseas.',
      options: ['turn down', 'set up', 'put on', 'take off'],
      noteRu: 'Отклонить предложение или убавить громкость/отопление. Звучит живее и мягче, чем reject.'
    },

    // ==================== B2 (16) ====================
    {
      id: 't-en-33',
      level: 'B2',
      word: 'drawback',
      part: 'noun',
      definition: 'A disadvantage or negative feature that makes something less attractive.',
      clue: 'The apartment is bright and spacious; the only ___ is the noisy street below.',
      options: ['drawback', 'breakthrough', 'shortcut', 'outcome'],
      noteRu: 'Минус или обратная сторона в остальном хорошего варианта. Часто: the main drawback, a major drawback.'
    },
    {
      id: 't-en-34',
      level: 'B2',
      word: 'assumption',
      part: 'noun',
      definition: 'Something you accept as true without checking or having firm proof.',
      clue: 'Our budget failed because it rested on the wrong ___ about fuel costs.',
      options: ['assumption', 'obligation', 'regulation', 'exception'],
      noteRu: 'Допущение или непроверенная догадка: make an assumption, challenge an assumption.'
    },
    {
      id: 't-en-35',
      level: 'B2',
      word: 'compromise',
      part: 'noun',
      definition: 'An agreement where each side gives up part of what it wants to reach a solution.',
      clue: 'Working remotely three days a week felt like a fair ___ for both sides.',
      options: ['compromise', 'deadline', 'conflict', 'obstacle'],
      noteRu: 'Компромисс: reach / strike a compromise. Как глагол может также означать «поставить под угрозу» (compromise security).'
    },
    {
      id: 't-en-36',
      level: 'B2',
      word: 'incentive',
      part: 'noun',
      definition: 'Something that motivates or encourages a person to take a particular action.',
      clue: 'Free childcare gave many parents a strong ___ to return to the office.',
      options: ['incentive', 'penalty', 'burden', 'rumor'],
      noteRu: 'Стимул, побудительный мотив (financial incentive, give someone an incentive to do).'
    },
    {
      id: 't-en-37',
      level: 'B2',
      word: 'overlook',
      part: 'verb',
      definition: 'To fail to notice an important detail or mistake, usually by accident.',
      clue: 'It is easy to ___ a small typo when you proofread your own text.',
      options: ['overlook', 'overcome', 'overtake', 'overhear'],
      noteRu: 'Упустить из виду или намеренно закрыть глаза на мелочь. Второе значение — выходить окнами на (the room overlooks the park).'
    },
    {
      id: 't-en-38',
      level: 'B2',
      word: 'outweigh',
      part: 'verb',
      definition: 'To be greater or more important than another factor when comparing options.',
      clue: 'In the long run, the benefits of clean energy clearly ___ the upfront cost.',
      options: ['outweigh', 'undermine', 'withstand', 'withhold'],
      noteRu: 'Перевешивать при взвешивании плюсов и минусов. Классическая пара: benefits outweigh the risks.'
    },
    {
      id: 't-en-39',
      level: 'B2',
      word: 'reassure',
      part: 'verb',
      definition: "To say or do something that removes someone else's worry or doubt.",
      clue: 'The pilot spoke calmly to ___ the passengers during the turbulence.',
      options: ['reassure', 'threaten', 'criticize', 'distract'],
      noteRu: 'Успокоить и вернуть уверенность (reassure someone that...). Сильнее и точнее, чем просто calm down.'
    },
    {
      id: 't-en-40',
      level: 'B2',
      word: 'allocate',
      part: 'verb',
      definition: 'To officially set aside a specific share of money, time, or resources for a purpose.',
      clue: 'The team decided to ___ two full days to testing before launch.',
      options: ['allocate', 'consume', 'accumulate', 'withdraw'],
      noteRu: 'Целенаправленно выделить ресурс под задачу: allocate time / funds / resources to something.'
    },
    {
      id: 't-en-41',
      level: 'B2',
      word: 'feasible',
      part: 'adj',
      definition: 'Practical and realistic enough to be achieved with the resources available.',
      clue: 'Finishing the redesign in one weekend does not look ___ with two developers.',
      options: ['feasible', 'fragile', 'hostile', 'trivial'],
      noteRu: 'Осуществимый на практике, реалистичный по срокам и ресурсам (a feasible plan, economically feasible).'
    },
    {
      id: 't-en-42',
      level: 'B2',
      word: 'subtle',
      part: 'adj',
      definition: 'Not loud or obvious; small and delicate enough that you need close attention to notice.',
      clue: 'There is a ___ difference between being firm and being aggressive.',
      options: ['subtle', 'obvious', 'harsh', 'urgent'],
      noteRu: 'Тонкий, едва заметный (буква b не читается). Часто: subtle hint, subtle shift, subtle flavor.'
    },
    {
      id: 't-en-43',
      level: 'B2',
      word: 'reluctant',
      part: 'adj',
      definition: 'Unwilling to do something and therefore slow or hesitant to agree.',
      clue: 'Many users are ___ to share their phone number on a new website.',
      options: ['reluctant', 'eager', 'confident', 'grateful'],
      noteRu: 'Не горящий желанием, неохотный: be reluctant to do something. Мягче и точнее, чем «не хотеть».'
    },
    {
      id: 't-en-44',
      level: 'B2',
      word: 'presumably',
      part: 'adv',
      definition: 'Used to say that something is very likely true based on what you know, though not confirmed.',
      clue: 'The lights are off and the car is gone, so they have ___ left already.',
      options: ['presumably', 'deliberately', 'reluctantly', 'simultaneously'],
      noteRu: '«По всей видимости / надо полагать» — передаёт логический вывод без стопроцентной гарантии.'
    },
    {
      id: 't-en-45',
      level: 'B2',
      word: 'thoroughly',
      part: 'adv',
      definition: 'Completely and with great care, paying attention to every single detail.',
      clue: 'Before signing the lease, read every clause ___ from start to finish.',
      options: ['thoroughly', 'briefly', 'roughly', 'casually'],
      noteRu: 'Основательно, досконально (check thoroughly, thoroughly enjoy). Не путать с through (через).'
    },
    {
      id: 't-en-46',
      level: 'B2',
      word: 'rule out',
      part: 'phrasal',
      definition: 'To decide that an option, cause, or possibility cannot happen and remove it from consideration.',
      clue: 'The doctor ran a quick test to ___ an infection.',
      options: ['rule out', 'bring about', 'come across', 'point out'],
      noteRu: 'Исключить вариант или гипотезу (rule out the possibility). Очень естественно в анализе и обсуждениях.'
    },
    {
      id: 't-en-47',
      level: 'B2',
      word: 'come up with',
      part: 'phrasal',
      definition: 'To think of and produce a new idea, plan, or workable solution.',
      clue: 'We need to ___ a simpler onboarding flow before Monday.',
      options: ['come up with', 'put up with', 'catch up with', 'keep up with'],
      noteRu: 'Придумать, предложить решение или идею. Не путать с put up with (мириться, терпеть).'
    },
    {
      id: 't-en-48',
      level: 'B2',
      word: 'fall behind',
      part: 'phrasal',
      definition: 'To make slower progress than expected or fail to keep up with a schedule or peers.',
      clue: 'After being sick for a week, he started to ___ on his coursework.',
      options: ['fall behind', 'get ahead', 'settle down', 'stand out'],
      noteRu: 'Отстать от графика, команды или платежей: fall behind schedule, fall behind on tasks.'
    },

    // ==================== C1 (16) ====================
    {
      id: 't-en-49',
      level: 'C1',
      word: 'bottleneck',
      part: 'noun',
      definition: 'A narrow stage in a process or system that slows down the entire flow of work.',
      clue: 'Manual code review became the biggest ___ in our weekly release cycle.',
      options: ['bottleneck', 'milestone', 'benchmark', 'blueprint'],
      noteRu: '«Узкое горлышко» процесса, которое тормозит всё остальное. Очень частая метафора в бизнесе и разработке.'
    },
    {
      id: 't-en-50',
      level: 'C1',
      word: 'caveat',
      part: 'noun',
      definition: 'A specific warning or condition that limits how a statement or offer should be read.',
      clue: 'The plan is free forever, with one important ___: storage is capped at five gigabytes.',
      options: ['caveat', 'verdict', 'excerpt', 'pledge'],
      noteRu: 'Важная оговорка или условие «но есть нюанс». Часто: with one caveat, add a caveat.'
    },
    {
      id: 't-en-51',
      level: 'C1',
      word: 'precedent',
      part: 'noun',
      definition: 'An earlier decision or event that serves as a guide or justification for future cases.',
      clue: 'Approving an exception today could set a risky ___ for future contracts.',
      options: ['precedent', 'substitute', 'remnant', 'symptom'],
      noteRu: 'Прецедент: set a precedent (создать прецедент), without precedent (беспрецедентно).'
    },
    {
      id: 't-en-52',
      level: 'C1',
      word: 'nuance',
      part: 'noun',
      definition: 'A very slight difference in meaning, tone, or feeling that matters to careful listeners.',
      clue: 'Literal translation often misses the emotional ___ of an everyday idiom.',
      options: ['nuance', 'jargon', 'rumor', 'cliche'],
      noteRu: 'Тонкий смысловой оттенок. Прилагательное nuanced означает «взвешенный, учитывающий оттенки».'
    },
    {
      id: 't-en-53',
      level: 'C1',
      word: 'mitigate',
      part: 'verb',
      definition: 'To make a negative effect, risk, or problem less severe or painful.',
      clue: 'Keeping regular backups helps ___ the damage of an unexpected hardware failure.',
      options: ['mitigate', 'aggravate', 'fabricate', 'speculate'],
      noteRu: 'Смягчить последствия или снизить риск (mitigate risk / impact). Антоним — aggravate или exacerbate.'
    },
    {
      id: 't-en-54',
      level: 'C1',
      word: 'scrutinize',
      part: 'verb',
      definition: 'To examine something very closely and critically to catch hidden flaws.',
      clue: 'Auditors will ___ every expense report submitted over the last quarter.',
      options: ['scrutinize', 'skim', 'endorse', 'dismiss'],
      noteRu: 'Тщательно и придирчиво изучать под лупой (в отличие от skim — бегло просмотреть).'
    },
    {
      id: 't-en-55',
      level: 'C1',
      word: 'undermine',
      part: 'verb',
      definition: "To gradually weaken someone's authority, trust, or chances of success from below.",
      clue: 'Contradicting your teammate in front of the client can ___ trust across the whole group.',
      options: ['undermine', 'reinforce', 'streamline', 'safeguard'],
      noteRu: 'Подрывать доверие, авторитет или усилия (undermine confidence / credibility). Не про физическое разрушение.'
    },
    {
      id: 't-en-56',
      level: 'C1',
      word: 'reconcile',
      part: 'verb',
      definition: 'To find a way for two conflicting ideas, accounts, or people to exist in harmony.',
      clue: 'It was difficult to ___ her ambitious timeline with the tiny engineering budget.',
      options: ['reconcile', 'escalate', 'postpone', 'isolate'],
      noteRu: 'Примирить противоречия или свести несовпадающие цифры/взгляды (reconcile A with B).'
    },
    {
      id: 't-en-57',
      level: 'C1',
      word: 'pragmatic',
      part: 'adj',
      definition: 'Focused on practical results and real conditions rather than abstract theory.',
      clue: 'Instead of chasing a perfect rewrite, she took a ___ approach and fixed the core bug first.',
      options: ['pragmatic', 'dogmatic', 'erratic', 'nostalgic'],
      noteRu: 'Приземлённо-практичный, нацеленный на рабочий результат (pragmatic solution, pragmatic mindset).'
    },
    {
      id: 't-en-58',
      level: 'C1',
      word: 'ambiguous',
      part: 'adj',
      definition: 'Open to more than one interpretation, making the intended meaning unclear.',
      clue: 'The contract wording was so ___ that both parties read it in opposite ways.',
      options: ['ambiguous', 'explicit', 'concise', 'impartial'],
      noteRu: 'Двусмысленный, допускающий разные трактовки. Антоним — explicit или unambiguous.'
    },
    {
      id: 't-en-59',
      level: 'C1',
      word: 'viable',
      part: 'adj',
      definition: 'Capable of working successfully and surviving over time under real-world constraints.',
      clue: 'Solar microgrids have become a ___ alternative for remote mountain villages.',
      options: ['viable', 'obsolete', 'arbitrary', 'redundant'],
      noteRu: 'Жизнеспособный в долгую (a viable option, commercially viable). Ближе к «жизнеспособный», чем просто possible.'
    },
    {
      id: 't-en-60',
      level: 'C1',
      word: 'inadvertently',
      part: 'adv',
      definition: 'Without intending to; accidentally through a moment of inattention.',
      clue: 'By clicking reply all, he ___ shared the draft notes with the entire company.',
      options: ['inadvertently', 'intentionally', 'persistently', 'predominantly'],
      noteRu: 'Непреднамеренно, по недосмотру. Точнее и вежливее, чем accidentally, в деловом и аналитическом контексте.'
    },
    {
      id: 't-en-61',
      level: 'C1',
      word: 'tentatively',
      part: 'adv',
      definition: 'In a cautious, provisional way that is not yet fully decided or certain.',
      clue: 'We have ___ booked the conference room for Tuesday, pending final confirmation.',
      options: ['tentatively', 'decisively', 'unanimously', 'permanently'],
      noteRu: 'Предварительно, осторожно, с возможностью пересмотреть (tentatively scheduled, tentatively agree).'
    },
    {
      id: 't-en-62',
      level: 'C1',
      word: 'iron out',
      part: 'phrasal',
      definition: 'To resolve the remaining minor problems or disagreements in a plan or agreement.',
      clue: 'The main deal is ready; we just need a short call to ___ a few minor details.',
      options: ['iron out', 'brush off', 'phase out', 'call off'],
      noteRu: 'Уладить шероховатости и мелкие нестыковки (iron out the kinks / details), как разгладить складки утюгом.'
    },
    {
      id: 't-en-63',
      level: 'C1',
      word: 'boil down to',
      part: 'phrasal',
      definition: 'To have one central point or basic reason when all extra details are stripped away.',
      clue: 'After two hours of debate, the whole disagreement seemed to ___ trust.',
      options: ['boil down to', 'live up to', 'get round to', 'stand up to'],
      noteRu: 'Сводиться по сути к главному (всё упирается в...). Очень сильный маркер ясного аналитического мышления.'
    },
    {
      id: 't-en-64',
      level: 'C1',
      word: 'brush off',
      part: 'phrasal',
      definition: "To treat someone's concern, warning, or remark as unimportant and ignore it.",
      clue: 'Management should not ___ early user complaints about data privacy.',
      options: ['brush off', 'carry through', 'back up', 'act on'],
      noteRu: 'Отмахнуться от критики, опасений или человека. Передаёт пренебрежительное «да ладно, ерунда».'
    }
  ],

  situations: [
    // ==================== A2 (10) ====================
    {
      id: 't-sit-1',
      level: 'A2',
      category: 'Кафе и сервис',
      prompt: 'Вы зашли в кофейню перед работой. Вам нужен кофе с собой, но с овсяным молоком вместо обычного и без сахара.',
      goal: 'Вежливо и естественно сделать заказ с уточнением ингредиентов.',
      chunks: ['Could I get...', 'with oat milk', 'to go, please'],
      models: [
        'Hi, could I get a medium latte with oat milk to go, please? No sugar.',
        'Can I have an Americano with a splash of oat milk to take away, please?'
      ],
      thinkTip: 'Носители не переводят «дайте мне» буквально как Give me — это звучит резко. В английском заказ почти всегда строится через Could I get / Can I have.'
    },
    {
      id: 't-sit-2',
      level: 'A2',
      category: 'Кафе и сервис',
      prompt: 'В ресторане официант спрашивает, всё ли в порядке, а ваш суп оказался еле тёплым. Вы не злитесь, просто хотите, чтобы его подогрели.',
      goal: 'Спокойно попросить подогреть блюдо, сохранив дружелюбный тон.',
      chunks: ['Sorry to bother you', 'a bit cold', 'could you warm this up'],
      models: [
        'Excuse me, sorry to bother you, but my soup is a bit cold. Could you warm it up for me?',
        'Everything looks great, except the soup is lukewarm. Would you mind heating it up a little?'
      ],
      thinkTip: 'Английская вежливость любит смягчители (a bit, a little) и форму просьбы вместо прямой жалобы («Суп холодный!»).'
    },
    {
      id: 't-sit-3',
      level: 'A2',
      category: 'Поездки',
      prompt: 'Вы вышли из метро в незнакомом районе и ищете вход в музей. Рядом стоит местный житель.',
      goal: 'Вежливо спросить дорогу, не звуча как учебник.',
      chunks: ['Excuse me', 'do you happen to know', 'which way is'],
      models: [
        'Excuse me, which way is the city museum from here?',
        'Hi, sorry to bother you. Could you tell me how to get to the museum?'
      ],
      thinkTip: 'Вместо кальки Tell me please, where is... естественнее начинать с Excuse me и мягкого вопроса Could you tell me или Which way is...'
    },
    {
      id: 't-sit-4',
      level: 'A2',
      category: 'Общение',
      prompt: 'Друг предлагает сходить сегодня в кино, но вы очень устали после рабочей недели и хотите просто отдохнуть дома.',
      goal: 'Тепло отказаться и предложить перенести встречу на выходные.',
      chunks: ['I would love to, but', 'I am pretty tired', 'how about this weekend'],
      models: [
        'I would love to, but I am pretty tired tonight. How about going this weekend instead?',
        'Thanks for asking! I am exhausted today, so can we take a rain check until Saturday?'
      ],
      thinkTip: 'В английском прямой отказ «No, I do not want to» звучит холодно. Принято сначала показать тепло (I would love to / Thanks for asking), а затем назвать причину и альтернативу.'
    },
    {
      id: 't-sit-5',
      level: 'A2',
      category: 'Повседневность',
      prompt: 'Вы в магазине одежды примерили куртку, но она тесновата в плечах. Вы хотите узнать, есть ли размер больше.',
      goal: 'Спросить у продавца другой размер.',
      chunks: ['Do you have this in', 'a size up', 'a bit tight'],
      models: [
        'Excuse me, this jacket is a bit tight. Do you have it in a larger size?',
        'Hi, could I try this in a size up, please?'
      ],
      thinkTip: 'Вместо дословного This size is small for me носители описывают посадку (a bit tight) и просят a size up или a larger size.'
    },
    {
      id: 't-sit-6',
      level: 'A2',
      category: 'Работа',
      prompt: 'Вы едете на утреннюю встречу в офис, но автобус застрял в пробке. Вы приедете примерно на 10 минут позже.',
      goal: 'Коротко предупредить коллегу в чате и назвать новое время.',
      chunks: ['running a bit late', 'stuck in traffic', 'be there in'],
      models: [
        'Hi! Sorry, I am running about ten minutes late — my bus is stuck in traffic. I will be there soon.',
        'Quick heads-up: I am stuck in traffic and should be there in ten minutes.'
      ],
      thinkTip: 'Фраза I am running late — главный живой шаблон для опоздания в пути. Она звучит естественнее, чем I will be late.'
    },
    {
      id: 't-sit-7',
      level: 'A2',
      category: 'Поездки',
      prompt: 'Вы прилетели в отель на два часа раньше времени заселения. Вы хотите узнать, можно ли оставить чемодан на ресепшене и пойти погулять.',
      goal: 'Уточнить про раннее заселение или хранение багажа.',
      chunks: ['a bit early', 'leave my luggage here', 'until check-in'],
      models: [
        'Hi, I know I am a bit early for check-in. Could I leave my luggage here for a couple of hours?',
        'Hello, is my room ready by any chance? If not, can I store my bag here until two?'
      ],
      thinkTip: 'Связка I know I am early сразу снимает напряжение и показывает, что вы понимаете правила отеля.'
    },
    {
      id: 't-sit-8',
      level: 'A2',
      category: 'Общение',
      prompt: 'Во время разговора с новым знакомым вы не расслышали слово из-за шума на улице и хотите, чтобы он повторил чуть медленнее.',
      goal: 'Естественно переспросить без неловкости.',
      chunks: ['Sorry, I did not catch that', 'a bit noisy here', 'say that again'],
      models: [
        'Sorry, I did not quite catch that — it is a bit noisy here. Could you say that again?',
        'Sorry, could you repeat that a little slower? The street noise got in the way.'
      ],
      thinkTip: 'Вместо школьного Repeat please или резкого What? носители почти всегда говорят Sorry, I did not catch that.'
    },
    {
      id: 't-sit-9',
      level: 'A2',
      category: 'Повседневность',
      prompt: 'Вы в гостях, и хозяин предлагает ещё кусок торта. Вы уже сыты и хотите вежливо отказаться, похвалив угощение.',
      goal: 'Вежливо отказаться от добавки, не обидев хозяина.',
      chunks: ['I am good, thanks', 'it was delicious', 'I am completely full'],
      models: [
        'I am good, thanks! The cake was delicious, but I am completely full.',
        'No more for me, thank you — it was amazing, I just cannot eat another bite.'
      ],
      thinkTip: 'I am good, thanks — универсальный дружелюбный отказ («спасибо, мне хватит»). Дословное I do not want звучит слишком прямолинейно.'
    },
    {
      id: 't-sit-10',
      level: 'A2',
      category: 'Мнение',
      prompt: 'Коллега спрашивает, понравился ли вам новый сериал, который все обсуждают. Вам понравились актёры, но сюжет показался затянутым.',
      goal: 'Дать сбалансированный отзыв без крайностей.',
      chunks: ['I really liked', 'a bit slow', 'overall'],
      models: [
        'I really liked the actors, though the story felt a bit slow in the middle.',
        'It was pretty good overall, just a little too long for my taste.'
      ],
      thinkTip: 'В английском мнении часто сначала отмечают плюс, а минус смягчают через though, a bit или for my taste.'
    },

    // ==================== B1 (10) ====================
    {
      id: 't-sit-11',
      level: 'B1',
      category: 'Работа',
      prompt: 'Во вторник у вас назначен созвон с коллегой, но вам поставили срочную встречу с клиентом на то же время. Нужно перенести созвон на среду.',
      goal: 'Вежливо предложить новое время и извиниться за перенос.',
      chunks: ['something came up', 'push our call back', 'does Wednesday work'],
      models: [
        'Hi! Something urgent came up on Tuesday. Could we push our call back to Wednesday afternoon instead?',
        'Sorry to move things around, but I have a client conflict on Tuesday. Would Wednesday at the same time work for you?'
      ],
      thinkTip: 'Вместо кальки transfer the meeting (в английском transfer — это про деньги или рейс) говорят move / reschedule / push back a meeting.'
    },
    {
      id: 't-sit-12',
      level: 'B1',
      category: 'Работа',
      prompt: 'На созвоне менеджер объясняет новую задачу, но вы не уверены, нужно ли закончить её к четвергу или к концу недели.',
      goal: 'Спокойно уточнить дедлайн и приоритеты, не выглядя растерянным.',
      chunks: ['just to make sure', 'on the same page', 'aiming for'],
      models: [
        'Just to make sure we are on the same page, are we aiming for Thursday or the end of the week?',
        'Quick question before I dive in: should I prioritize getting a draft ready by Thursday?'
      ],
      thinkTip: 'Вместо I did not understand (что перекладывает вину на вас или собеседника) в рабочей культуре используют Just to make sure we are on the same page.'
    },
    {
      id: 't-sit-13',
      level: 'B1',
      category: 'Общение',
      prompt: 'Вы случайно встретили в торговом центре бывшего одногруппника, с которым не виделись пару лет, но у вас через 10 минут запись к врачу.',
      goal: 'Искренне обрадоваться встрече и мягко объяснить, что нужно бежать.',
      chunks: ['so good to see you', 'I wish I could stay', 'let us catch up'],
      models: [
        'Oh, hi! It is so good to see you! I wish I could stay and chat, but I have an appointment in ten minutes. Let us catch up properly soon!',
        'No way, what a surprise! I have to run right now, but text me so we can grab coffee next week.'
      ],
      thinkTip: 'Глагол catch up идеально передаёт «поболтать и наверстать, что нового за всё это время» — одним точным блоком вместо длинного объяснения.'
    },
    {
      id: 't-sit-14',
      level: 'B1',
      category: 'Кафе и сервис',
      prompt: 'Вы получили посылку из интернет-магазина, но внутри оказалась кружка со сколом. Вы пишете в поддержку, приложив фото.',
      goal: 'Чётко описать проблему и запросить замену или возврат средств.',
      chunks: ['arrived damaged', 'attached a photo', 'replacement or a refund'],
      models: [
        'Hi, my order arrived today, but unfortunately the mug is chipped. I have attached a photo — could you arrange a replacement or a refund?',
        'Hello, I just received order 4821 and the item arrived damaged. Let me know how we can sort out a replacement.'
      ],
      thinkTip: 'Фокус на факте и решении (arrived damaged + could you arrange) работает гораздо лучше, чем эмоциональные жалобы.'
    },
    {
      id: 't-sit-15',
      level: 'B1',
      category: 'Поездки',
      prompt: 'Ваш рейс задержали на три часа, и вы боитесь не успеть на стыковочный самолёт. Вы подходите к стойке авиакомпании.',
      goal: 'Узнать, успеете ли на пересадку и какие есть варианты перебронирования.',
      chunks: ['connecting flight', 'tight transfer', 'rebook me on'],
      models: [
        'Hi, my flight is delayed and I am worried I will miss my connecting flight. Could you check if there is a later one you can rebook me on?',
        'Excuse me, with this three-hour delay my transfer is going to be very tight. What are my options if I miss the connection?'
      ],
      thinkTip: 'Слова connecting flight и rebook сразу переводят разговор в конкретную плоскость авиакомпании, без долгих описаний.'
    },
    {
      id: 't-sit-16',
      level: 'B1',
      category: 'Мнение',
      prompt: 'Друзья спорят, стоит ли ехать в отпуск с туром или планировать всё самостоятельно. Вас спрашивают, что вы об этом думаете.',
      goal: 'Показать плюсы обоих подходов и высказать личное предпочтение.',
      chunks: ['it depends on', 'on the one hand', 'personally, I prefer'],
      models: [
        'Honestly, it depends on how much time you have. Tours save effort, but personally I prefer planning things myself for the flexibility.',
        'On the one hand, a guided trip is stress-free; on the other hand, going solo lets you move at your own pace.'
      ],
      thinkTip: 'Вместо рубленного I think that... начинайте с рамок (It depends on, Honestly, Personally) — речь сразу звучит зрелой и естественной.'
    },
    {
      id: 't-sit-17',
      level: 'B1',
      category: 'Повседневность',
      prompt: 'Сосед сверху уже третий вечер подряд громко включает музыку после одиннадцати. Вы поднимаетесь к нему поговорить без ссоры.',
      goal: 'Попросить сделать тише твёрдо, но доброжелательно.',
      chunks: ['sorry to knock so late', 'walls are pretty thin', 'turn it down a bit'],
      models: [
        'Hi, sorry to knock so late. The walls here are pretty thin, and I have an early morning — would you mind turning the music down a bit?',
        'Hey, I hate to be that neighbor, but the bass comes right through my ceiling. Could you lower the volume after eleven?'
      ],
      thinkTip: 'Приём «виноваты тонкие стены» (The walls are pretty thin) снижает конфликтность: вы решаете общую проблему, а не нападаете на человека.'
    },
    {
      id: 't-sit-18',
      level: 'B1',
      category: 'Работа',
      prompt: 'Коллега просит вас сегодня помочь с большой презентацией, но у вас уже горят две собственные задачи с дедлайном вечером.',
      goal: 'Вежливо обозначить границы по времени и предложить реалистичную помощь.',
      chunks: ['my plate is pretty full', 'by the end of the day', 'I could take a look tomorrow'],
      models: [
        'I would love to help, but my plate is pretty full until five today. I could take a look at the slides first thing tomorrow if that still works.',
        'I am tied up with two deadlines today, so I cannot take on the whole deck, though I can review the final draft tomorrow morning.'
      ],
      thinkTip: 'Идиомы my plate is full и I am tied up позволяют отказать профессионально, без ощущения «я не хочу тебе помогать».'
    },
    {
      id: 't-sit-19',
      level: 'B1',
      category: 'Общение',
      prompt: 'Друг помог вам перевезти вещи на новую квартиру и потратил на это половину субботы. Вы хотите искренне его отблагодарить.',
      goal: 'Выразить живую благодарность и предложить угостить ужином.',
      chunks: ['I really appreciate', 'could not have done it', 'dinner is on me'],
      models: [
        'I really appreciate you giving up your Saturday to help me move. I could not have done it without you — dinner is on me!',
        'Seriously, thank you so much for all the heavy lifting today. Let me buy you dinner to say thanks.'
      ],
      thinkTip: 'Выражение dinner is on me («ужин за мой счёт») звучит в разы естественнее, чем I will pay for your dinner.'
    },
    {
      id: 't-sit-20',
      level: 'B1',
      category: 'Повседневность',
      prompt: 'Вы пришли на групповое занятие по йоге впервые и хотите предупредить тренера, что у вас иногда побаливает колено.',
      goal: 'Коротко сообщить об ограничении и спросить про щадящие варианты.',
      chunks: ['just a quick heads-up', 'acts up sometimes', 'easier variation'],
      models: [
        'Hi, it is my first class here — just a quick heads-up that my left knee acts up sometimes, so I might take things slow.',
        'Hey, I have a slightly sensitive knee. Could you let me know if there is an easier variation for any deep bends?'
      ],
      thinkTip: 'Фразовый глагол act up отлично описывает сустав или технику, которые «иногда шалят / дают о себе знать».'
    },

    // ==================== B2 (10) ====================
    {
      id: 't-sit-21',
      level: 'B2',
      category: 'Работа',
      prompt: 'На обсуждении проекта коллега предлагает запустить фичу без тестирования, чтобы успеть к пятнице. Вы видите в этом серьёзный риск для пользователей.',
      goal: 'Возразить конструктивно, не обесценивая идею коллеги.',
      chunks: ['I see where you are coming from', 'my main concern is', 'what if we'],
      models: [
        'I see where you are coming from on the Friday target, though my main concern is shipping bugs to live users. What if we release a smaller version with basic tests?',
        'I get why speed matters here, but skipping testing could backfire. Could we cut the scope slightly so we still have time to verify it?'
      ],
      thinkTip: 'В англоязычной деловой культуре несогласие почти всегда начинается с признания логики собеседника (I see where you are coming from), а затем переходит к риску и альтернативе.'
    },
    {
      id: 't-sit-22',
      level: 'B2',
      category: 'Работа',
      prompt: 'Вы уже неделю ждёте обратную связь от клиента по коммерческому предложению. Нужно мягко напомнить о себе, не звуча навязчиво.',
      goal: 'Написать аккуратный follow-up и подтолкнуть к следующему шагу.',
      chunks: ['checking in on', 'had a chance to review', 'happy to jump on a quick call'],
      models: [
        'Hi Alex, just checking in to see if you have had a chance to review the proposal. Happy to jump on a quick call if any questions came up.',
        'Hope your week is going well. I wanted to follow up on the quote I sent last Monday and see how things look on your end.'
      ],
      thinkTip: 'Избегайте прямого Did you read my email? — оно звучит как упрёк. Оборот have you had a chance to... уважает занятость собеседника.'
    },
    {
      id: 't-sit-23',
      level: 'B2',
      category: 'Мнение',
      prompt: 'На дискуссии о будущем удалённой работы вас просят прокомментировать тезис о том, что удалёнка якобы разрушает командный дух.',
      goal: 'Дать взвешенный, аргументированный ответ с нюансами.',
      chunks: ['there is some truth to', 'that said', 'it really comes down to'],
      models: [
        'There is some truth to that if a team never communicates intentionally. That said, I think strong culture really comes down to clear habits, not sharing an office.',
        'I would not go that far. Remote work does make casual chats harder, yet plenty of distributed teams build great trust through regular check-ins.'
      ],
      thinkTip: 'Связка That said («при этом / с другой стороны») позволяет изящно развернуть аргумент, не используя бесконечное but.'
    },
    {
      id: 't-sit-24',
      level: 'B2',
      category: 'Общение',
      prompt: 'Близкий друг рассказал о сложной ситуации на работе и выглядит подавленным. Вы хотите поддержать его, не навязывая непрошеных советов.',
      goal: 'Проявить эмпатию и оставить выбор за другом — просто выговориться или обсудить варианты.',
      chunks: ['that sounds really rough', 'do you want to vent', 'I am here for you'],
      models: [
        'That sounds really rough, I am sorry you are dealing with that. Do you just want to vent right now, or would you like to brainstorm options together?',
        'No wonder you are drained — that is a lot to handle at once. Whatever you need right now, I am here for you.'
      ],
      thinkTip: 'Вопрос Do you want to vent or look for solutions? — очень естественный современный паттерн поддержки в английском.'
    },
    {
      id: 't-sit-25',
      level: 'B2',
      category: 'Кафе и сервис',
      prompt: 'В счёте в ресторане вы заметили блюдо, которое вы не заказывали. Вы хотите спокойно решить ошибку с официантом.',
      goal: 'Указать на ошибку в чеке тактично и уверенно.',
      chunks: ['there might be a small mix-up', 'we did not actually order', 'could you double-check'],
      models: [
        'Excuse me, I think there might be a small mix-up on the bill — we did not actually order the extra starter. Could you double-check it for us?',
        'Hi, sorry to flag this, but it looks like an extra drink ended up on our check by mistake.'
      ],
      thinkTip: 'Слово mix-up («путаница») и глагол ended up описывают ошибку нейтрально, без обвинения в обмане.'
    },
    {
      id: 't-sit-26',
      level: 'B2',
      category: 'Поездки',
      prompt: 'Вы арендовали машину в путешествии и при осмотре на парковке заметили свежую царапину на бампере, которой нет в акте.',
      goal: 'Попросить сотрудника зафиксировать повреждение до выезда, чтобы потом не списали штраф.',
      chunks: ['before I drive off', 'get this noted down', 'just to be on the safe side'],
      models: [
        'Hi, before I drive off, could we get this scratch on the rear bumper noted down on the form? Just to be on the safe side.',
        'Excuse me, I spotted a mark here that is not on the inspection sheet. Could you add it and sign off before I leave?'
      ],
      thinkTip: 'Фраза just to be on the safe side («на всякий случай, для подстраховки») звучит по-деловому и не создаёт атмосферы подозрительности.'
    },
    {
      id: 't-sit-27',
      level: 'B2',
      category: 'Работа',
      prompt: 'Во время презентации вам задали сложный технический вопрос, точный ответ на который вы прямо сейчас не помните.',
      goal: 'Достойно признать паузу и пообещать точный ответ после встречи, не теряя авторитета.',
      chunks: ['off the top of my head', 'I want to give you accurate numbers', 'circle back to you'],
      models: [
        'That is a great question. I do not have the exact figure off the top of my head, and I want to give you accurate numbers — let me check and circle back to you this afternoon.',
        'Honestly, I would rather verify that than guess. I will look into it right after this meeting and send you a quick note.'
      ],
      thinkTip: 'Оборот off the top of my head («навскидку, по памяти») показывает, что вы владеете темой, просто не хотите называть непроверенную цифру.'
    },
    {
      id: 't-sit-28',
      level: 'B2',
      category: 'Повседневность',
      prompt: 'Вы договариваетесь с арендодателем о продлении договора на год, но он хочет поднять цену выше рынка. Вы хотите поторговаться, опираясь на то, что вы аккуратный и надёжный жилец.',
      goal: 'Мягко предложить встречную цену, подчеркнув выгоду для владельца.',
      chunks: ['I have really enjoyed living here', 'a bit steeper than', 'meet somewhere in the middle'],
      models: [
        'I have really enjoyed living here and would love to renew, though the proposed increase is a bit steeper than similar places nearby. Could we meet somewhere in the middle?',
        'Since I have always paid on time and kept the place in great shape, would you be open to keeping the increase closer to five percent?'
      ],
      thinkTip: 'В переговорах на английском отлично работает связка ценности (always paid on time) + мягкий вопрос (would you be open to...).'
    },
    {
      id: 't-sit-29',
      level: 'B2',
      category: 'Мнение',
      prompt: 'Вас спрашивают, стоит ли сейчас тратить деньги на дорогой годовой курс или сначала попробовать бесплатные материалы.',
      goal: 'Посоветовать прагматичный поэтапный подход.',
      chunks: ['test the waters', 'before committing to', 'pays off'],
      models: [
        'I would test the waters with free resources for a few weeks before committing to a full-year plan, just to see if the format clicks for you.',
        'A structured course definitely pays off if you struggle with discipline, though trying a couple of sample lessons first is a smart move.'
      ],
      thinkTip: 'Идиома test the waters («прощупать почву») экономит целое предложение объяснений и звучит очень живо.'
    },
    {
      id: 't-sit-30',
      level: 'B2',
      category: 'Общение',
      prompt: 'Вы поняли, что на вчерашней встрече перебили коллегу и прозвучали слишком резко. Вы хотите коротко и искренне извиниться наедине.',
      goal: 'Принести взрослое извинение без самобичевания и лишних оправданий.',
      chunks: ['I wanted to apologize for', 'came across as', 'I should have let you finish'],
      models: [
        'Hey, I wanted to apologize for cutting you off yesterday — looking back, I came across way too blunt. I should have let you finish your point.',
        'Quick note: I realized I jumped in too fast during your update yesterday. Sorry about that, I really value your input.'
      ],
      thinkTip: 'Глагол come across («прозвучать / произвести впечатление со стороны») помогает признать эффект своих слов без драматизации.'
    },

    // ==================== C1 (10) ====================
    {
      id: 't-sit-31',
      level: 'C1',
      category: 'Работа',
      prompt: 'На совещании стейкхолдер постоянно добавляет новые требования в уже согласованный спринт, не сдвигая дедлайн.',
      goal: 'Спокойно обозначить компромисс по срокам, объёму и качеству, не уходя в конфронтацию.',
      chunks: ['happy to fold that in', 'trade-off', 'what should we deprioritize'],
      models: [
        'We are happy to fold that in, though it does introduce a trade-off with our Friday release. If this takes priority, which existing item should we push to next sprint?',
        'That makes sense as a goal, yet our current capacity is fully spoken for. Would you rather extend the timeline or trim part of the original scope?'
      ],
      thinkTip: 'Сильный приём уровня C1 — перевести конфликт «да/нет» в совместный выбор приоритетов (trade-off, deprioritize).'
    },
    {
      id: 't-sit-32',
      level: 'C1',
      category: 'Работа',
      prompt: 'Вам нужно дать конструктивную обратную связь талантливому сотруднику: его работа качественная, но он часто сдаёт задачи в последний момент, из-за чего нервничает команда.',
      goal: 'Обозначить влияние на команду конкретно и уважительно, с фокусом на улучшение процесса.',
      chunks: ['your work is consistently strong', 'the ripple effect', 'build in a buffer'],
      models: [
        'Your output is consistently strong, and everyone trusts your quality. Where we are feeling friction is the last-minute handoffs — could we build in a small buffer so the rest of the team is not scrambling?',
        'I really appreciate the care you put into every deliverable. That said, late submissions have a ripple effect on QA, so let us figure out how to flag bottlenecks a day earlier.'
      ],
      thinkTip: 'Фокус на процессе (friction, ripple effect, build in a buffer) убирает ощущение личной атаки и сразу ведёт к решению.'
    },
    {
      id: 't-sit-33',
      level: 'C1',
      category: 'Мнение',
      prompt: 'В подкасте или на панели вас спрашивают, заменит ли искусственный интеллект творческие профессии в ближайшие пять лет.',
      goal: 'Дать точный, нешаблонный ответ, разводя автоматизацию рутины и авторский вкус.',
      chunks: ['it is less about replacing and more about', 'raises the bar', 'commodity'],
      models: [
        'I think it is less about outright replacement and more about reshaping where human judgment sits. As generic output becomes a commodity, taste and context actually grow more valuable.',
        'Routine production will certainly shrink, yet that only raises the bar for original direction, empathy, and accountability — things tools cannot own.'
      ],
      thinkTip: 'Конструкция less about X and more about Y мгновенно делает аргумент точнее и уводит разговор от примитивного «да или нет».'
    },
    {
      id: 't-sit-34',
      level: 'C1',
      category: 'Общение',
      prompt: 'На ужине в компании зашёл напряжённый политический спор, и атмосфера явно накаляется. Вы хотите мягко перевести разговор в более спокойное русло.',
      goal: 'Снять напряжение с лёгкой дипломатией, никого не одёргивая грубо.',
      chunks: ['I can tell everyone cares deeply', 'before we lose the whole evening', 'on a lighter note'],
      models: [
        'I can tell everyone feels strongly about this, and we could probably debate it until midnight. Before we lose the whole evening to it, how was your trip to Lisbon, Maya?',
        'Clearly there is a lot to unpack there — maybe one for another night! On a lighter note, did anyone try that new place around the corner?'
      ],
      thinkTip: 'On a lighter note («если перейти к более лёгкой теме») — классический английский мостик для смены тона без неловкой паузы.'
    },
    {
      id: 't-sit-35',
      level: 'C1',
      category: 'Работа',
      prompt: 'Вы получили оффер от интересной компании, но предложенная зарплата чуть ниже ваших ожиданий. Вы готовы принять предложение, если условия немного подкорректируют.',
      goal: 'Уверенно и доброжелательно начать переговоры о компенсации.',
      chunks: ['genuinely excited about the role', 'a slight gap', 'is there any flexibility'],
      models: [
        'I am genuinely excited about the team and the role, and this is definitely my top choice. Looking at the full package, there is a slight gap compared to my target range — is there any flexibility on the base salary?',
        'Thank you for putting this offer together; I would love to make it work. Given the scope we discussed, would you be open to revisiting the compensation slightly?'
      ],
      thinkTip: 'Слова slight gap и flexibility переводят торг в сотрудничество: мы вместе закрываем небольшой разрыв, а не спорим о цене.'
    },
    {
      id: 't-sit-36',
      level: 'C1',
      category: 'Кафе и сервис',
      prompt: 'В отеле высокого класса вас заселили в номер с видом на шумную стройку, хотя вы бронировали тихий номер с видом на сад. Вы просите переселить вас.',
      goal: 'Твёрдо и с достоинством отстоять условия бронирования без повышения голоса.',
      chunks: ['I was under the impression', 'specifically booked', 'would you be able to move us'],
      models: [
        'Hi, I hate to cause any trouble, but I specifically booked a quiet garden-view room and ours faces active construction. Would you be able to move us to something closer to what we reserved?',
        'Excuse me, I was under the impression our reservation was for the garden wing. Given the noise outside, could you check what else is available tonight?'
      ],
      thinkTip: 'Чем выше уровень сервиса, тем сильнее работает спокойная точность: specifically booked + вежливый запрос на действие.'
    },
    {
      id: 't-sit-37',
      level: 'C1',
      category: 'Поездки',
      prompt: 'В совместной поездке с друзьями вы замечаете, что группа пытается втиснуть слишком много музеев в один день, и все начинают уставать и раздражаться.',
      goal: 'Предложить снизить темп или разделиться на пару часов без чувства вины.',
      chunks: ['no need to force it', 'split up for a bit', 'regroup for dinner'],
      models: [
        'Honestly, we do not need to see everything at a sprint. What if whoever wants the second museum goes ahead, and a couple of us grab a slow coffee and regroup for dinner?',
        'I love how ambitious our list is, though I am hitting a wall a bit. Shall we split up for the afternoon and meet back around seven?'
      ],
      thinkTip: 'Фразы hitting a wall («выдохнуться») и regroup («снова собраться вместе») делают предложение лёгким и без обид.'
    },
    {
      id: 't-sit-38',
      level: 'C1',
      category: 'Мнение',
      prompt: 'Коллега увлечённо рассказывает о новом трендовом инструменте и предлагает перевести на него всю компанию. Вы скептичны, но открыты к фактам.',
      goal: 'Выразить здоровый скептицизм и предложить небольшой пилот вместо резкого переезда.',
      chunks: ['I am cautiously optimistic', 'migration overhead', 'run a small pilot'],
      models: [
        'It definitely looks promising on paper, though I am cautious about the migration overhead. What if we run a small pilot with one team before committing the whole org?',
        'I can see the appeal, yet tools like this often hide switching costs. Let us test it on a low-risk project first and see whether the gains hold up.'
      ],
      thinkTip: 'Выражение on paper («в теории / на бумаге») позволяет мягко поставить под сомнение рекламный блеск, не обесценивая энтузиазм коллеги.'
    },
    {
      id: 't-sit-39',
      level: 'C1',
      category: 'Повседневность',
      prompt: 'Знакомый просит вас «по дружбе» бесплатно сделать серьёзную профессиональную работу, которая займёт у вас не меньше выходных.',
      goal: 'Сохранить добрые отношения, но чётко отделить дружбу от платной работы.',
      chunks: ['I would love to point you in the right direction', 'my freelance calendar', 'happy to share a quick tip'],
      models: [
        'I am happy to jump on a fifteen-minute call and point you in the right direction, though a full build is a bit more than I can take on outside paid client work right now.',
        'I appreciate you thinking of me! Since my schedule is tight, I cannot take it on as a favor, but I can either send you my standard rate or recommend someone great.'
      ],
      thinkTip: 'Чёткая граница в английском часто даётся через пару: что вы готовы подарить по дружбе (point you in the right direction) + где проходит черта (outside paid work).'
    },
    {
      id: 't-sit-40',
      level: 'C1',
      category: 'Общение',
      prompt: 'После долгой дискуссии вы поняли, что изначально были неправы, а аргумент собеседника действительно сильнее вашего.',
      goal: 'Уверенно и красиво признать изменение своей позиции.',
      chunks: ['fair point', 'you have actually changed my mind', 'I had not factored in'],
      models: [
        'Fair point — I had not factored in the maintenance cost. Looking at it that way, you have actually changed my mind.',
        'You know what, I stand corrected. That angle makes a lot more sense than my original take.'
      ],
      thinkTip: 'Короткие реплики Fair point и I stand corrected в англоязычной культуре воспринимаются как признак силы и ясности ума, а не слабости.'
    }
  ],

  frames: [
    // ==================== A2 (11) ====================
    {
      id: 't-fr-1',
      level: 'A2',
      frame: 'would you mind -ing',
      frameMeaning: 'Не возражаешь, если... / Не мог бы ты... (очень вежливая просьба)',
      source: 'Please close the window because it is cold here.',
      sourceRu: 'Закрой, пожалуйста, окно, потому что тут холодно.',
      task: 'Переформулируй просьбу мягче с помощью конструкции would you mind -ing.',
      models: [
        'Would you mind closing the window? It is a bit chilly in here.',
        'Would you mind shutting the window for a minute? It is getting cold.'
      ],
      thinkTip: 'В английском вместо прямого повелительного наклонения просьбу часто упаковывают в вопрос о комфорте собеседника — после mind всегда идёт -ing.'
    },
    {
      id: 't-fr-2',
      level: 'A2',
      frame: "I'd rather",
      frameMeaning: 'Я бы предпочёл / мне бы лучше...',
      source: 'I do not want to go to a loud bar; walking in the park is better for me.',
      sourceRu: 'Я не хочу идти в шумный бар, мне лучше погулять в парке.',
      task: 'Вырази предпочтение компактно через конструкцию I would rather (I\'d rather).',
      models: [
        "I'd rather walk in the park than go to a loud bar.",
        "Honestly, I'd rather take a quiet walk in the park tonight."
      ],
      thinkTip: 'После I\'d rather сразу идёт голый инфинитив без to (walk, stay, wait). Это короче и живее, чем длинное I prefer to...'
    },
    {
      id: 't-fr-3',
      level: 'A2',
      frame: 'it takes + time + to',
      frameMeaning: 'Требуется столько-то времени, чтобы...',
      source: 'I need twenty minutes when I walk from my flat to the office.',
      sourceRu: 'Мне нужно двадцать минут, чтобы дойти от квартиры до офиса.',
      task: 'Перестрой мысль от лица времени через конструкцию it takes + время + to.',
      models: [
        'It takes me twenty minutes to walk from my flat to the office.',
        'It takes about twenty minutes to get to the office on foot.'
      ],
      thinkTip: 'Русский часто начинает с «я трачу / мне нужно», а английский любит безличное It takes... — так фокус сразу падает на длительность.'
    },
    {
      id: 't-fr-4',
      level: 'A2',
      frame: 'feel like -ing',
      frameMeaning: 'Быть в настроении сделать что-то / хотеться',
      source: 'I do not have the mood to cook dinner tonight.',
      sourceRu: 'У меня сегодня нет настроения готовить ужин.',
      task: 'Передай отсутствие настроения естественно с помощью feel like -ing.',
      models: [
        "I don't really feel like cooking dinner tonight.",
        "I don't feel like making anything tonight — shall we order in?"
      ],
      thinkTip: 'Вместо кальки have a mood носители почти всегда говорят feel like + существительное или -ing (feel like pizza, feel like staying in).'
    },
    {
      id: 't-fr-5',
      level: 'A2',
      frame: "there's no need to",
      frameMeaning: 'Нет никакой необходимости / не нужно',
      source: 'You do not have to hurry because our train leaves in an hour.',
      sourceRu: 'Тебе не нужно торопиться, наш поезд через час.',
      task: 'Смягчи реплику и сними спешку через there\'s no need to.',
      models: [
        "There's no need to rush — our train doesn't leave for another hour.",
        "Relax, there's no need to hurry; we have plenty of time before the train."
      ],
      thinkTip: 'There\'s no need to звучит спокойнее и дружелюбнее, чем You should not или You must not.'
    },
    {
      id: 't-fr-6',
      level: 'A2',
      frame: 'be good at -ing',
      frameMeaning: 'Хорошо уметь что-то / ловко справляться с...',
      source: 'She knows how to explain difficult ideas very clearly.',
      sourceRu: 'Она умеет очень понятно объяснять сложные вещи.',
      task: 'Опиши навык естественнее с помощью be good at -ing.',
      models: [
        'She is really good at explaining difficult ideas clearly.',
        'She is great at breaking down complex ideas.'
      ],
      thinkTip: 'Русское «хорошо умеет» в английском чаще превращается не в can well, а в be good at + -ing.'
    },
    {
      id: 't-fr-7',
      level: 'A2',
      frame: 'how about -ing',
      frameMeaning: 'Как насчёт того, чтобы... (лёгкое предложение)',
      source: 'I suggest that we stop for coffee before we continue driving.',
      sourceRu: 'Предлагаю остановиться на кофе, прежде чем ехать дальше.',
      task: 'Сделай предложение лёгким и разговорным через how about -ing.',
      models: [
        'How about stopping for a quick coffee before we keep driving?',
        'How about grabbing a coffee before we get back on the road?'
      ],
      thinkTip: 'I suggest that we... звучит слишком официально среди друзей. How about + -ing сразу создаёт живой диалог.'
    },
    {
      id: 't-fr-8',
      level: 'A2',
      frame: 'make sure (that)',
      frameMeaning: 'Обязательно проверь / проследи, чтобы...',
      source: 'Do not forget to lock the back door when you go out.',
      sourceRu: 'Не забудь запереть заднюю дверь, когда будешь выходить.',
      task: 'Переформулируй напоминание через конструкцию make sure.',
      models: [
        'Make sure you lock the back door before you leave.',
        'Please make sure the back door is locked when you head out.'
      ],
      thinkTip: 'Make sure — один из главных английских глаголов заботы и контроля. Работает и в быту, и в деловых письмах.'
    },
    {
      id: 't-fr-9',
      level: 'A2',
      frame: 'used to + verb',
      frameMeaning: 'Раньше регулярно делал / раньше было так (а теперь нет)',
      source: 'In the past I drank three cups of coffee a day, but now I drink tea.',
      sourceRu: 'Раньше я пил по три чашки кофе в день, а теперь пью чай.',
      task: 'Сократи контраст прошлого и настоящего с помощью used to.',
      models: [
        'I used to drink three cups of coffee a day, but now I mostly drink tea.',
        'I used to have coffee three times a day before I switched to tea.'
      ],
      thinkTip: 'Used to одним блоком заменяет «раньше в прошлом» и автоматически подсказывает слушателю, что сейчас всё изменилось.'
    },
    {
      id: 't-fr-10',
      level: 'A2',
      frame: 'in case',
      frameMeaning: 'На случай, если... (действие заранее для подстраховки)',
      source: 'Take a light jacket because maybe the evening will be cold.',
      sourceRu: 'Возьми лёгкую куртку, потому что вечером, возможно, похолодает.',
      task: 'Объедини совет и причину подстраховки с помощью in case.',
      models: [
        'Take a light jacket in case it gets cold this evening.',
        'Bring a jacket just in case the temperature drops later.'
      ],
      thinkTip: 'После in case для будущего используют настоящее время (in case it rains), а не will. Это экономит слова вроде maybe и probably.'
    },
    {
      id: 't-fr-11',
      level: 'A2',
      frame: 'get + adjective',
      frameMeaning: 'Становиться каким-то (переход в новое состояние)',
      source: 'It is becoming dark outside, so we should go home.',
      sourceRu: 'На улице темнеет, так что нам пора домой.',
      task: 'Передай изменение состояния проще и живее через get + прилагательное.',
      models: [
        'It is getting dark outside, so we should probably head home.',
        'Let us start heading back — it is getting pretty dark.'
      ],
      thinkTip: 'В живой речи глагол get заменяет книжное become почти во всех бытовых переменах: get dark, get tired, get hungry, get cold.'
    },

    // ==================== B1 (11) ====================
    {
      id: 't-fr-12',
      level: 'B1',
      frame: 'turns out (that)',
      frameMeaning: 'Оказывается / в итоге выяснилось, что...',
      source: 'Later we discovered that the restaurant had moved to another street.',
      sourceRu: 'Позже мы узнали, что ресторан переехал на другую улицу.',
      task: 'Перестрой фразу через конструкцию turns out / turned out.',
      models: [
        'It turned out that the restaurant had moved to another street.',
        'Turns out the restaurant moved to a different street last month.'
      ],
      thinkTip: 'Turns out идеально передаёт момент неожиданного открытия. В разговорной речи it в начале часто опускают: Turns out we took the wrong bus.'
    },
    {
      id: 't-fr-13',
      level: 'B1',
      frame: 'end up -ing',
      frameMeaning: 'В итоге оказаться / в конечном счёте сделать (часто не по плану)',
      source: 'We planned a short walk, but finally we stayed in the cafe for three hours.',
      sourceRu: 'Мы планировали короткую прогулку, но в итоге просидели в кафе три часа.',
      task: 'Передай неожиданный итог через конструкцию end up -ing.',
      models: [
        'We only meant to take a short walk, but we ended up staying at the cafe for three hours.',
        'We ended up spending three hours in the cafe instead of walking.'
      ],
      thinkTip: 'End up + -ing заменяет громоздкое «в конечном итоге получилось, что мы...». Мозг сразу переходит к результату.'
    },
    {
      id: 't-fr-14',
      level: 'B1',
      frame: 'be supposed to',
      frameMeaning: 'По идее должен / так задумано по плану или правилу',
      source: 'The package had to arrive yesterday according to the plan, but it is still not here.',
      sourceRu: 'По плану посылка должна была прийти вчера, но её до сих пор нет.',
      task: 'Вырази расхождение между ожиданием и реальностью через be supposed to.',
      models: [
        'The package was supposed to arrive yesterday, but it still has not shown up.',
        'This delivery was supposed to get here yesterday.'
      ],
      thinkTip: 'Be supposed to — ключ к идее «так должно было быть по договорённости или прогнозу», особенно когда реальность пошла иначе.'
    },
    {
      id: 't-fr-15',
      level: 'B1',
      frame: 'get used to -ing',
      frameMeaning: 'Привыкать к чему-то новому или непривычному',
      source: 'It was strange for me to wake up at six, but now it feels normal.',
      sourceRu: 'Мне было странно вставать в шесть, но я привык и теперь это нормально.',
      task: 'Передай процесс привыкания через get used to -ing.',
      models: [
        'It took a few weeks, but I finally got used to waking up at six.',
        'I am still getting used to waking up at six every morning.'
      ],
      thinkTip: 'Здесь to — предлог, поэтому за ним идёт существительное или глагол на -ing (get used to driving, а не to drive).'
    },
    {
      id: 't-fr-16',
      level: 'B1',
      frame: "it's worth -ing",
      frameMeaning: 'Стоит сделать / это оправдывает время или деньги',
      source: 'You should definitely visit the old market because it is very interesting.',
      sourceRu: 'Тебе точно стоит сходить на старый рынок, там очень интересно.',
      task: 'Порекомендуй место короче и естественнее через it\'s worth -ing.',
      models: [
        "It's definitely worth visiting the old market while you are in town.",
        'The old market is well worth checking out if you have an hour.'
      ],
      thinkTip: 'После worth ставят сразу -ing без to: worth seeing, worth trying. Это звучит как живой совет, а не наставление.'
    },
    {
      id: 't-fr-17',
      level: 'B1',
      frame: 'manage to',
      frameMeaning: 'Суметь, всё-таки справиться несмотря на трудность',
      source: 'The traffic was terrible, yet we arrived at the airport on time.',
      sourceRu: 'Пробки были ужасные, но нам всё же удалось приехать в аэропорт вовремя.',
      task: 'Подчеркни преодоление трудности с помощью manage to.',
      models: [
        'Despite the terrible traffic, we still managed to reach the airport on time.',
        'Traffic was awful, but somehow we managed to get to the airport in time.'
      ],
      thinkTip: 'Manage to точнее, чем could, когда речь об успешном конкретном действии вопреки помехам.'
    },
    {
      id: 't-fr-18',
      level: 'B1',
      frame: 'tend to',
      frameMeaning: 'Иметь привычку / обычно вести себя определённым образом',
      source: 'In most cases I work better in the morning than late at night.',
      sourceRu: 'В большинстве случаев я лучше работаю утром, чем поздно вечером.',
      task: 'Опиши закономерность мягко и естественно через tend to.',
      models: [
        'I tend to focus much better in the morning than late at night.',
        'I tend to get my best work done early in the day.'
      ],
      thinkTip: 'Tend to избавляет от категоричных always и never, делая описание привычек и трендов точным и взрослым.'
    },
    {
      id: 't-fr-19',
      level: 'B1',
      frame: 'no wonder',
      frameMeaning: 'Неудивительно, что... (логичная причина налицо)',
      source: 'You slept only four hours, so it is not surprising that you feel tired.',
      sourceRu: 'Ты спал всего четыре часа, так что неудивительно, что ты устал.',
      task: 'Сделай реплику живой и эмоциональной с помощью no wonder.',
      models: [
        'You only got four hours of sleep — no wonder you are exhausted!',
        'No wonder you feel tired if you only slept four hours.'
      ],
      thinkTip: 'No wonder сразу связывает причину и следствие одной короткой реакцией вместо тяжеловесного It is not surprising that...'
    },
    {
      id: 't-fr-20',
      level: 'B1',
      frame: 'have something done',
      frameMeaning: 'Сделать что-то в сервисе / руками специалиста',
      source: 'A mechanic repaired my brakes at the garage yesterday.',
      sourceRu: 'Вчера мне починили тормоза в автосервисе.',
      task: 'Переформулируй фразу от своего лица через have something done.',
      models: [
        'I had my brakes repaired at the garage yesterday.',
        'I finally had my car brakes fixed yesterday.'
      ],
      thinkTip: 'В русском мы говорим «я подстригся» или «я починил тормоза», а в английском I cut my hair значит «подстриг себя сам». Для сервиса нужен блок have + объект + V3.'
    },
    {
      id: 't-fr-21',
      level: 'B1',
      frame: "can't help -ing",
      frameMeaning: 'Не могу удержаться / невольно делаю что-то',
      source: 'Every time I hear that song, I cannot stop myself from smiling.',
      sourceRu: 'Каждый раз, когда слышу эту песню, невольно улыбаюсь.',
      task: 'Вырази непроизвольную реакцию через can\'t help -ing.',
      models: [
        "I can't help smiling every time I hear that song.",
        "Whenever that song comes on, I can't help smiling."
      ],
      thinkTip: 'Здесь help означает не «помогать», а «удержаться / предотвратить». После конструкции всегда идёт форма на -ing.'
    },
    {
      id: 't-fr-22',
      level: 'B1',
      frame: 'as long as',
      frameMeaning: 'При условии, что... / главное чтобы...',
      source: 'You can borrow my bike, on the condition that you bring it back before eight.',
      sourceRu: 'Можешь взять мой велосипед при условии, что вернёшь его до восьми.',
      task: 'Замени официальное условие на естественное as long as.',
      models: [
        'You can borrow my bike as long as you bring it back before eight.',
        'Sure, take my bike — as long as it is back by eight.'
      ],
      thinkTip: 'As long as звучит гораздо естественнее в устной речи, чем on the condition that или provided that.'
    },

    // ==================== B2 (11) ====================
    {
      id: 't-fr-23',
      level: 'B2',
      frame: 'might as well',
      frameMeaning: 'Раз уж так вышло, можно и... / хуже не будет',
      source: 'The bus is gone and it is a nice evening, so maybe we should just walk home.',
      sourceRu: 'Автобус ушёл, а вечер приятный — раз уж так, давай просто дойдём пешком.',
      task: 'Передай этот прагматичный выбор с помощью might as well.',
      models: [
        'We missed the bus and the weather is nice, so we might as well walk home.',
        'Since the next bus is ages away, we might as well just walk.'
      ],
      thinkTip: 'Might as well выражает особое английское настроение: «раз уж обстоятельства сложились так, это самый разумный вариант».'
    },
    {
      id: 't-fr-24',
      level: 'B2',
      frame: 'bound to',
      frameMeaning: 'Наверняка, неизбежно произойдёт',
      source: 'With so many people leaving work at five, there will definitely be heavy traffic.',
      sourceRu: 'Раз столько людей уходит с работы в пять, пробки точно будут.',
      task: 'Передай уверенный прогноз компактно через be bound to.',
      models: [
        'With everyone leaving work at five, traffic is bound to be heavy.',
        "At five o'clock on a Friday, there is bound to be a traffic jam."
      ],
      thinkTip: 'Be bound to звучит естественнее, чем will definitely, когда вывод очевиден из самой логики ситуации.'
    },
    {
      id: 't-fr-25',
      level: 'B2',
      frame: "as far as I'm concerned",
      frameMeaning: 'Что касается меня / на мой взгляд',
      source: 'In my personal opinion, the older design was much easier to navigate.',
      sourceRu: 'На мой личный взгляд, в старом дизайне было намного проще ориентироваться.',
      task: 'Обозначь личную позицию естественно через as far as I\'m concerned.',
      models: [
        "As far as I'm concerned, the older design was much easier to navigate.",
        "As far as I'm concerned, the previous layout worked far better."
      ],
      thinkTip: 'Хорошо очерчивает границу: вы говорите чётко и твёрдо, но именно от своего имени, не навязывая мнение как абсолютную истину.'
    },
    {
      id: 't-fr-26',
      level: 'B2',
      frame: "it's not that... it's just that...",
      frameMeaning: 'Дело не в том, что... просто...',
      source: 'I do not dislike your idea, I only think we lack time to build it now.',
      sourceRu: 'Мне нравится твоя идея, просто у нас сейчас не хватит времени её реализовать.',
      task: 'Разведи личное отношение и реальную причину через it\'s not that... it\'s just that...',
      models: [
        "It's not that I dislike the idea — it's just that we don't have the time to build it right now.",
        "It's not that the plan is bad; it's just that our timeline is too tight."
      ],
      thinkTip: 'Одна из лучших дипломатических конструкций: сначала снимаете ложное подозрение, затем спокойно называете суть.'
    },
    {
      id: 't-fr-27',
      level: 'B2',
      frame: 'come across as',
      frameMeaning: 'Производить впечатление / казаться со стороны',
      source: 'People who do not know him often think he is strict, although he is very kind.',
      sourceRu: 'Людям со стороны он часто кажется строгим, хотя на деле очень добрый.',
      task: 'Опиши внешнее впечатление через фразовый блок come across as.',
      models: [
        'He can come across as strict at first, even though he is genuinely kind.',
        'At first glance he comes across as serious, but he is actually super warm.'
      ],
      thinkTip: 'Come across as точно разделяет «каким человек кажется» и «какой он есть на самом деле».'
    },
    {
      id: 't-fr-28',
      level: 'B2',
      frame: "can't afford to",
      frameMeaning: 'Не можем позволить себе (про время, риск или репутацию, не только деньги)',
      source: 'We are too close to launch, so making another big delay would be very dangerous.',
      sourceRu: 'Мы слишком близко к запуску, чтобы допускать ещё одну большую задержку.',
      task: 'Переформулируй ограничение остро и кратко через can\'t afford to.',
      models: [
        "We are too close to launch — we simply can't afford to slip another week.",
        "At this stage, we can't afford to risk another major delay."
      ],
      thinkTip: 'В английском afford свободно применяется к времени, вниманию и ошибкам: can\'t afford to lose time / ignore feedback.'
    },
    {
      id: 't-fr-29',
      level: 'B2',
      frame: 'be about to',
      frameMeaning: 'Вот-вот собираться что-то сделать',
      source: 'I was ready to leave the apartment in one second when my phone rang.',
      sourceRu: 'Я уже буквально выходил из квартиры, когда зазвонил телефон.',
      task: 'Передай момент «в шаге от действия» с помощью be about to.',
      models: [
        'I was just about to walk out the door when my phone rang.',
        'I was about to leave the apartment when you called.'
      ],
      thinkTip: 'Be about to ловит мгновение прямо перед действием. Добавление just делает картинку ещё точнее.'
    },
    {
      id: 't-fr-30',
      level: 'B2',
      frame: "there's no point in -ing",
      frameMeaning: 'Нет никакого смысла делать это',
      source: 'It is useless to argue about yesterday because we cannot change it.',
      sourceRu: 'Бесполезно спорить о вчерашнем — мы уже не можем это изменить.',
      task: 'Вырази мысль естественнее с помощью there\'s no point in -ing.',
      models: [
        "There's no point in arguing about yesterday when we can't change it.",
        "There's no point stressing over what already happened."
      ],
      thinkTip: 'Вместо книжного It is useless to... носители почти всегда выбирают There\'s no point (in) + -ing.'
    },
    {
      id: 't-fr-31',
      level: 'B2',
      frame: 'would rather + subject + past',
      frameMeaning: 'Предпочёл бы, чтобы другой человек сделал (или не делал) что-то',
      source: 'Please do not share this draft with the client before I check it.',
      sourceRu: 'Пожалуйста, не отправляй этот черновик клиенту, пока я его не проверю.',
      task: 'Передай мягкую, но твёрдую просьбу через I\'d rather you didn\'t...',
      models: [
        "I'd rather you didn't share this draft with the client until I have reviewed it.",
        "I'd rather you held off on sending the draft until I take a quick look."
      ],
      thinkTip: 'Когда после would rather появляется другой человек, глагол уходит в форму Past Simple, хотя речь идёт о настоящем или будущем.'
    },
    {
      id: 't-fr-32',
      level: 'B2',
      frame: 'happen to',
      frameMeaning: 'Случайно оказаться / мягкий вопрос «случаем не...»',
      source: 'Do you know by accident if there is an ATM inside this building?',
      sourceRu: 'Вы случайно не знаете, есть ли в этом здании банкомат?',
      task: 'Сделай вопрос предельно вежливым и естественным с помощью happen to.',
      models: [
        'Do you happen to know if there is an ATM in this building?',
        'Excuse me, would you happen to know where the nearest ATM is?'
      ],
      thinkTip: 'Вместо громоздкого by accident / accidentally английский просто вставляет глагол happen to перед основным глаголом.'
    },
    {
      id: 't-fr-33',
      level: 'B2',
      frame: 'what matters is',
      frameMeaning: 'Что действительно важно, так это... (фокус на главном)',
      source: 'Speed is not the most important thing; clear communication is the main thing.',
      sourceRu: 'Скорость не главное — важнее всего понятная коммуникация.',
      task: 'Смести акцент в конец предложения с помощью фокус-конструкции what matters is.',
      models: [
        'Speed helps, but what really matters is clear communication.',
        'What matters most here is that everyone stays on the same page.'
      ],
      thinkTip: 'Английский любит расщеплённые предложения (cleft sentences) вроде What matters is..., чтобы поставить главную мысль под прожектор.'
    },

    // ==================== C1 (11) ====================
    {
      id: 't-fr-34',
      level: 'C1',
      frame: 'not so much X as Y',
      frameMeaning: 'Не столько X, сколько Y (точное уточнение смысла)',
      source: 'The problem is not really the price; the real problem is the unpredictable quality.',
      sourceRu: 'Проблема не столько в цене, сколько в непредсказуемом качестве.',
      task: 'Сформулируй контраст элегантно через not so much X as Y.',
      models: [
        'The issue is not so much the price as the unpredictable quality.',
        'It is not so much a budget problem as a consistency problem.'
      ],
      thinkTip: 'Эта рамка сразу показывает тонкость анализа: вы не отрицаете X на сто процентов, а точно смещаете центр тяжести на Y.'
    },
    {
      id: 't-fr-35',
      level: 'C1',
      frame: "it's only a matter of time before",
      frameMeaning: 'Это лишь вопрос времени, прежде чем...',
      source: 'Sooner or later another competitor will copy this feature.',
      sourceRu: 'Рано или поздно конкуренты точно скопируют эту функцию.',
      task: 'Усиль ощущение неизбежности с помощью it\'s only a matter of time before.',
      models: [
        "It's only a matter of time before a competitor copies this feature.",
        "With results like these, it's just a matter of time before others follow suit."
      ],
      thinkTip: 'После before в этой конструкции обычно используется Present Simple (copies, notices), что делает фразу собранной и веской.'
    },
    {
      id: 't-fr-36',
      level: 'C1',
      frame: 'be reluctant to',
      frameMeaning: 'Неохотно решаться / сдерживаться из-за сомнений',
      source: 'Many small shops do not really want to adopt new payment systems because of the fees.',
      sourceRu: 'Многие небольшие магазины не горят желанием переходить на новые платёжные системы из-за комиссий.',
      task: 'Замени простое do not want на более точное be reluctant to.',
      models: [
        'Many small shops are reluctant to adopt new payment systems because of the fees.',
        'Small business owners remain reluctant to switch while transaction fees stay high.'
      ],
      thinkTip: 'Reluctant передаёт не упрямый отказ, а понятную настороженность и сомнения — незаменимо в аналитике и деловых обсуждениях.'
    },
    {
      id: 't-fr-37',
      level: 'C1',
      frame: 'be under the impression (that)',
      frameMeaning: 'Полагать / исходить из того, что... (когда вскрылось недоразумение)',
      source: 'I thought the meeting had been moved to Thursday, so I did not join today.',
      sourceRu: 'Я думал, встречу перенесли на четверг, поэтому не подключился сегодня.',
      task: 'Объясни недоразумение дипломатично через be under the impression.',
      models: [
        'Sorry I missed it — I was under the impression that the meeting had been moved to Thursday.',
        'I was under the impression we were meeting on Thursday instead.'
      ],
      thinkTip: 'Гораздо изящнее и профессиональнее, чем You told me wrong или I thought: фраза нейтрально описывает несовпадение ожиданий.'
    },
    {
      id: 't-fr-38',
      level: 'C1',
      frame: 'it goes without saying',
      frameMeaning: 'Само собой разумеется',
      source: 'Obviously, customer data must stay encrypted at every stage.',
      sourceRu: 'Разумеется, данные клиентов должны оставаться зашифрованными на каждом этапе.',
      task: 'Введи базовый принцип уверенно через it goes without saying.',
      models: [
        'It goes without saying that customer data must stay encrypted at every stage.',
        'It goes without saying that security comes first before we ship anything.'
      ],
      thinkTip: 'Отличный маркер очевидного фундамента, от которого вы отталкиваетесь перед главной новой мыслью.'
    },
    {
      id: 't-fr-39',
      level: 'C1',
      frame: 'what with X and Y',
      frameMeaning: 'Учитывая и X, и Y (накопление нескольких обстоятельств)',
      source: 'Because of the office move and two sick teammates, we fell slightly behind.',
      sourceRu: 'Из-за переезда офиса и болезни двух коллег мы немного отстали от графика.',
      task: 'Собери несколько причин в живой разговорный блок what with X and Y.',
      models: [
        'What with the office move and two teammates out sick, we fell slightly behind.',
        'We have been stretched thin this week, what with the move and the flu going around.'
      ],
      thinkTip: 'What with звучит удивительно живо и по-родному, когда нужно объяснить усталость или задержку суммой сразу нескольких факторов.'
    },
    {
      id: 't-fr-40',
      level: 'C1',
      frame: 'be prone to',
      frameMeaning: 'Быть подверженным / склонным к (обычно нежелательному явлению)',
      source: 'Manual data entry often has small human mistakes.',
      sourceRu: 'Ручной ввод данных часто приводит к мелким человеческим ошибкам.',
      task: 'Сформулируй уязвимость кратко и точно через be prone to.',
      models: [
        'Manual data entry is prone to small human errors.',
        'Any process that relies on copying numbers by hand is prone to mistakes.'
      ],
      thinkTip: 'В отличие от нейтрального tend to, конструкция be prone to почти всегда указывает на риск, сбой или слабое место.'
    },
    {
      id: 't-fr-41',
      level: 'C1',
      frame: 'as + adj + as it is',
      frameMeaning: 'Как бы [прилагательное] это ни было (уступка перед трезвым выводом)',
      source: 'Even though the offer is very tempting, moving abroad right now is not realistic.',
      sourceRu: 'Хотя предложение очень заманчивое, переезд за границу сейчас нереалистичен.',
      task: 'Сделай уступку выразительнее через конструкцию as tempting as it is.',
      models: [
        'As tempting as the offer is, moving abroad right now just is not realistic.',
        'Tempting as it is, I do not think relocating this year makes sense for us.'
      ],
      thinkTip: 'Вынос прилагательного вперёд сразу задаёт высокий ритм и показывает, что решение принято не сгоряча, а после взвешивания.'
    },
    {
      id: 't-fr-42',
      level: 'C1',
      frame: 'to put it mildly',
      frameMeaning: 'Мягко говоря (британско-ироничное сдержанное преуменьшение)',
      source: 'The product launch went very badly and everyone was upset.',
      sourceRu: 'Запуск продукта прошёл очень плохо, мягко говоря.',
      task: 'Добавь сдержанную выразительность с помощью to put it mildly.',
      models: [
        'The product launch was bumpy, to put it mildly.',
        'To put it mildly, the release did not go according to plan.'
      ],
      thinkTip: 'Английская речь любит understatement (намеренное преуменьшение): спокойное bumpy, to put it mildly часто бьёт сильнее, чем disaster.'
    },
    {
      id: 't-fr-43',
      level: 'C1',
      frame: 'let alone',
      frameMeaning: 'Не говоря уже о... (усиление отрицания от малого к большему)',
      source: 'I do not even have time to read one chapter, and definitely not the whole book.',
      sourceRu: 'У меня нет времени даже на одну главу, не говоря уже о целой книге.',
      task: 'Убери повтор отрицания и свяжи части через let alone.',
      models: [
        'I barely have time to read a single chapter, let alone the whole book.',
        'I cannot even get through ten pages this week, let alone finish the book.'
      ],
      thinkTip: 'Let alone всегда идёт после отрицательной или ограничительной первой части (not even, barely, hard to) и мгновенно усиливает контраст.'
    },
    {
      id: 't-fr-44',
      level: 'C1',
      frame: 'have a hard time -ing',
      frameMeaning: 'Испытывать трудности с тем, чтобы... / с трудом удаваться',
      source: 'It is very difficult for me to fall asleep when I drink espresso after five.',
      sourceRu: 'Мне очень трудно уснуть, если я пью эспрессо после пяти.',
      task: 'Передай сложность естественно и без книжного It is difficult for me через have a hard time -ing.',
      models: [
        'I always have a hard time falling asleep if I drink espresso after five.',
        'I have a really hard time winding down at night after late coffee.'
      ],
      thinkTip: 'Have a hard time + -ing звучит намного живее, чем It is difficult for me to... и идеально подходит для описания личного опыта.'
    }
  ]
};

if (typeof module !== 'undefined') module.exports = { thinkingData };
