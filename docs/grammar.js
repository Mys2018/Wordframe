const grammarExercise = (id, sentence, cue, answers, explanation, answerGloss, translation, glosses) => ({
  id, sentence, cue, answers,
  ...(answerGloss ? { answerGloss } : {}),
  ...(translation ? { translation } : {}),
  ...(glosses ? { glosses } : {}),
  explanation
});

const grammarTopics = [
  {
    id: 'present-simple',
    group: 'Времена',
    title: 'Present Simple',
    level: 'A1',
    rule: 'Используй Present Simple для привычек, расписаний и фактов. С he, she и it добавляй к глаголу -s или -es. После do и does глагол остаётся в начальной форме.',
    examples: [
      ['Mia works from home on Fridays.', 'По пятницам Мия работает из дома.'],
      ["He doesn't drink coffee.", 'Он не пьёт кофе.']
    ],
    exercises: [
      grammarExercise('present-simple-walk', 'Nina usually ___ to work.', 'walk', ['walks'], 'Usually указывает на привычку. С Nina добавляем -s.', 'ходит пешком', 'Нина обычно ходит на работу пешком.', ['Нина', 'обычно', 'на', 'работу']),
      grammarExercise('present-simple-watch', 'Tom ___ TV every evening.', 'watch', ['watches'], 'С Tom у глагола watch появляется окончание -es.', 'смотрит', 'Том смотрит телевизор каждый вечер.', ['Том', 'телевизор', 'каждый', 'вечер']),
      grammarExercise('present-simple-like', 'I ___ very sweet tea.', 'not / like', ['do not like', "don't like"], 'После I ставим do not и начальную форму like.', 'не люблю', 'Я не люблю очень сладкий чай.', ['я', 'очень', 'сладкий', 'чай']),
      grammarExercise('present-simple-leave', 'The first train ___ at six every morning.', 'leave', ['leaves'], 'Расписание передаётся через Present Simple. С the first train добавляем -s.', 'отправляется', 'Первый поезд отправляется в шесть каждое утро.', ['артикль', 'первый', 'поезд', 'в', 'шесть', 'каждое', 'утро']),
      grammarExercise('present-simple-drink', 'My brother ___ coffee after lunch.', 'not / drink', ['does not drink', "doesn't drink"], 'С my brother в отрицании используем does not и начальную форму drink.', 'не пьёт', 'Мой брат не пьёт кофе после обеда.', ['мой', 'брат', 'кофе', 'после', 'обеда']),
      grammarExercise('present-simple-speak', 'How many languages ___ she speak?', 'do / does', ['does'], 'В вопросе с she нужен вспомогательный глагол does.', 'вспомогательный глагол', 'На скольких языках она говорит?', ['сколько', 'много', 'языков', 'она', 'говорит']),
      grammarExercise('present-simple-open', 'This bakery ___ at seven on weekdays.', 'open', ['opens'], 'Регулярное расписание требует Present Simple. С this bakery добавляем -s.', 'открывается', 'Эта пекарня открывается в семь по будням.', ['эта', 'пекарня', 'в', 'семь', 'по', 'будням'])
    ]
  },
  {
    id: 'present-continuous',
    group: 'Времена',
    title: 'Present Continuous',
    level: 'A1',
    rule: 'Используй am, is или are и форму на -ing, чтобы описать действие в процессе сейчас. Эта форма также подходит для временной ситуации, которая длится в текущий период.',
    examples: [
      ["I'm making dinner right now.", 'Я сейчас готовлю ужин.'],
      ["They're staying with friends this week.", 'На этой неделе они живут у друзей.']
    ],
    exercises: [
      grammarExercise('present-continuous-sleep', 'Please be quiet. The baby ___ right now.', 'sleep', ['is sleeping'], 'Речь о действии в момент разговора. С the baby ставим is.', 'спит', 'Пожалуйста, потише. Малыш сейчас спит.', ['пожалуйста', 'будь', 'тихим', 'артикль', 'малыш', 'прямо', 'сейчас']),
      grammarExercise('present-continuous-wait', 'Look! They ___ for us outside.', 'wait', ['are waiting'], 'Ожидание происходит сейчас. С they ставим are waiting.', 'ждут', 'Смотри! Они ждут нас на улице.', ['смотри', 'они', 'предлог после wait', 'нас', 'снаружи']),
      grammarExercise('present-continuous-write', 'I ___ an email at the moment.', 'write', ['am writing'], 'С I нужна форма am. Перед -ing у write выпадает конечная e.', 'пишу', 'Я сейчас пишу электронное письмо.', ['я', 'артикль', 'письмо', 'в', 'артикль', 'момент']),
      grammarExercise('present-continuous-cook', 'Can you call later? We ___ dinner right now.', 'cook', ['are cooking', "'re cooking"], 'Действие происходит прямо сейчас. С we используем are cooking.', 'готовим', 'Можешь позвонить позже? Мы сейчас готовим ужин.', ['можешь', 'ты', 'позвонить', 'позже', 'мы', 'ужин', 'прямо', 'сейчас']),
      grammarExercise('present-continuous-stay', 'Lena ___ with her cousin this month while her flat is painted.', 'stay', ['is staying', "'s staying"], 'This month указывает на временную ситуацию. С Lena ставим is staying.', 'живёт', 'В этом месяце Лена живёт у двоюродной сестры, пока в её квартире красят стены.', ['Лена', 'у', 'её', 'двоюродной сестры', 'в этот', 'месяц', 'пока', 'её', 'квартира', 'глагол-связка', 'красится']),
      grammarExercise('present-continuous-rain', 'Take off your coat. It ___ anymore.', 'not / rain', ['is not raining', "isn't raining"], 'Речь о погоде в текущий момент. В отрицании с it ставим is not raining.', 'не идёт дождь', 'Снимай пальто. Дождь уже не идёт.', ['сними', 'часть take off', 'твоё', 'пальто', 'оно', 'больше']),
      grammarExercise('present-continuous-work', 'Why ___ you working so late tonight?', 'be', ['are'], 'В вопросе Present Continuous с you на первое место ставится are.', 'вспомогательный глагол', 'Почему ты работаешь так поздно сегодня вечером?', ['почему', 'ты', 'работаешь', 'так', 'поздно', 'сегодня вечером'])
    ]
  },
  {
    id: 'present-perfect',
    group: 'Времена',
    title: 'Present Perfect',
    level: 'A2',
    rule: 'Ставь have или has и третью форму глагола, когда сообщаешь об опыте до настоящего момента или о результате, который важен сейчас. С указанием законченного времени вроде yesterday используй Past Simple.',
    examples: [
      ["I've lost my key. Can you let me in?", 'Я потерял ключ. Можешь меня впустить?'],
      ['Have you ever tried sushi?', 'Ты когда-нибудь пробовал суши?']
    ],
    exercises: [
      grammarExercise('present-perfect-see', 'This is the best film I ___ so far this year.', 'see', ['have seen'], 'So far this year означает «с начала года до сих пор». Третья форма see — seen.', 'видел', 'Это лучший фильм, который я видел в этом году.', ['это', 'глагол-связка', 'артикль', 'лучший', 'фильм', 'я', 'до', 'сих пор', 'в этом', 'году']),
      grammarExercise('present-perfect-know', 'I first met Leo in 2018 and I ___ him ever since.', 'know', ['have known'], 'Знакомство началось раньше и продолжается сейчас. Для know употребляется форма have known.', 'знаю', 'Я впервые встретил Лео в 2018 году и знаю его с тех пор.', ['я', 'впервые', 'встретил', 'Лео', 'в', 'и', 'я', 'его', 'с', 'тех пор']),
      grammarExercise('present-perfect-break', 'Someone ___ the window. There is glass all over the floor.', 'break', ['has broken'], 'По осколкам виден результат сейчас. С someone нужны has и третья форма broken.', 'разбил', 'Кто-то разбил окно. По всему полу осколки стекла.', ['кто-то', 'артикль', 'окно', 'там', 'есть', 'стекло', 'по', 'всему', 'артикль', 'полу']),
      grammarExercise('present-perfect-finish', 'We ___ our project, so we can go home early.', 'already / finish', ['have already finished', "'ve already finished"], 'Already подчёркивает готовый результат к настоящему моменту.', 'уже закончили', 'Мы уже закончили проект, поэтому можем уйти домой пораньше.', ['мы', 'наш', 'проект', 'поэтому', 'мы', 'можем', 'пойти', 'домой', 'пораньше']),
      grammarExercise('present-perfect-visit', 'Max ___ Japan, but he plans to go next spring.', 'never / visit', ['has never visited', "'s never visited"], 'Говорим о жизненном опыте до сегодняшнего дня. С Max ставим has never visited.', 'никогда не бывал в', 'Макс никогда не был в Японии, но планирует поехать следующей весной.', ['Макс', 'Японии', 'но', 'он', 'планирует', 'частица инфинитива', 'поехать', 'следующей', 'весной']),
      grammarExercise('present-perfect-arrive', 'Good news! The courier ___ with our parcels.', 'just / arrive', ['has just arrived', "'s just arrived"], 'Just указывает на только что свершившееся событие с результатом сейчас.', 'только что прибыл', 'Хорошие новости! Курьер только что приехал с нашими посылками.', ['хорошие', 'новости', 'артикль', 'курьер', 'с', 'нашими', 'посылками']),
      grammarExercise('present-perfect-lose', 'I cannot get in because I ___ my office badge.', 'lose', ['have lost', "'ve lost"], 'Важен результат сейчас: без пропуска нельзя войти. Третья форма lose — lost.', 'потерял', 'Я не могу войти, потому что потерял свой пропуск в офис.', ['я', 'не могу', 'попасть', 'внутрь', 'потому что', 'я', 'мой', 'офисный', 'пропуск'])
    ]
  },
  {
    id: 'present-perfect-continuous',
    group: 'Времена',
    title: 'Present Perfect Continuous',
    level: 'B1',
    rule: 'Форма have или has been + глагол на -ing подчёркивает процесс до настоящего момента. Она часто показывает, как долго идёт действие, или объясняет видимые последствия недавно закончившегося действия.',
    examples: [
      ["I've been looking for my glasses all morning.", 'Я всё утро ищу очки.'],
      ['Your hands are dirty. Have you been gardening?', 'У тебя грязные руки. Ты работал в саду?']
    ],
    exercises: [
      grammarExercise('present-perfect-continuous-study', 'You ___ for hours and you are still at your desk. Take a break!', 'study', ['have been studying'], 'Подчёркиваем, что учёба длится уже несколько часов и ещё продолжается.', 'учишься', 'Ты учишься уже несколько часов и всё ещё за столом. Сделай перерыв!', ['ты', 'в течение', 'часов', 'и', 'ты', 'глагол-связка', 'всё ещё', 'за', 'твоим', 'столом', 'сделай', 'артикль', 'перерыв']),
      grammarExercise('present-perfect-continuous-run', 'Why are you out of breath? — I ___.', 'run', ['have been running'], 'Действие до настоящего момента объясняет, почему говорящий запыхался.', 'бегал', 'Почему ты запыхался? — Я бегал.', ['почему', 'глагол-связка', 'ты', 'вне', 'предлог', 'дыхания', 'я']),
      grammarExercise('present-perfect-continuous-rain', 'It ___ since dawn, and it is still raining now.', 'rain', ['has been raining'], 'Дождь начался на рассвете и всё ещё идёт. С it ставим has been raining.', 'идёт дождь', 'Дождь идёт с рассвета и всё ещё не прекратился.', ['оно', 'с', 'рассвета', 'и', 'оно', 'глагол-связка', 'всё ещё', 'идёт дождь', 'сейчас']),
      grammarExercise('present-perfect-continuous-wait', 'We ___ for this bus since half past four.', 'wait', ['have been waiting', "'ve been waiting"], 'Since half past four подчёркивает длительность ожидания до настоящего момента.', 'ждём', 'Мы ждём этот автобус с половины пятого.', ['мы', 'предлог после wait', 'этот', 'автобус', 'с', 'половины', 'после', 'четырёх']),
      grammarExercise('present-perfect-continuous-learn', 'Maya ___ Spanish for two years and speaks quite fluently now.', 'learn', ['has been learning', "'s been learning"], 'For two years показывает длительный процесс, продолжающийся до сих пор.', 'учит', 'Майя учит испанский уже два года и сейчас говорит довольно бегло.', ['Майя', 'испанский', 'в течение', 'двух', 'лет', 'и', 'говорит', 'довольно', 'бегло', 'сейчас']),
      grammarExercise('present-perfect-continuous-paint', 'Why is there paint on your sleeves? — I ___ the hallway.', 'paint', ['have been painting', "'ve been painting"], 'Видимое последствие сейчас (краска на рукавах) объясняется недавним процессом.', 'красил', 'Почему у тебя краска на рукавах? — Я красил коридор.', ['почему', 'есть', 'там', 'краска', 'на', 'твоих', 'рукавах', 'я', 'артикль', 'коридор']),
      grammarExercise('present-perfect-continuous-sleep', 'He looks exhausted because he ___ well lately.', 'not / sleep', ['has not been sleeping', "hasn't been sleeping"], 'Lately и состояние усталости указывают на недавний длительный процесс в отрицании.', 'плохо спит', 'Он выглядит вымотанным, потому что в последнее время плохо спит.', ['он', 'выглядит', 'вымотанным', 'потому что', 'он', 'хорошо', 'в последнее время'])
    ]
  },
  {
    id: 'past-simple',
    group: 'Времена',
    title: 'Past Simple',
    level: 'A1',
    rule: 'Используй Past Simple для завершённых действий в прошлом, особенно когда известно, когда они произошли. У правильных глаголов добавляй -ed, а у неправильных используй вторую форму. После did нужна начальная форма.',
    examples: [
      ['We visited the museum yesterday.', 'Мы вчера посетили музей.'],
      ['Did you find your keys?', 'Ты нашёл свои ключи?']
    ],
    exercises: [
      grammarExercise('past-simple-go', 'We ___ to the cinema last Saturday.', 'go', ['went'], 'Last Saturday указывает на завершённое прошлое. Вторая форма go — went.', 'ходили', 'В прошлую субботу мы ходили в кино.', ['мы', 'в', 'артикль', 'кино', 'в прошлую', 'субботу']),
      grammarExercise('past-simple-stop', 'The rain ___ an hour ago.', 'stop', ['stopped'], 'An hour ago требует Past Simple. В stopped удваивается p.', 'прекратился', 'Дождь прекратился час назад.', ['артикль', 'дождь', 'артикль', 'час', 'назад']),
      grammarExercise('past-simple-hear', 'I ___ the phone last night.', 'not / hear', ['did not hear', "didn't hear"], 'В отрицании прошедшее время выражает did. Hear остаётся в начальной форме.', 'не слышал', 'Я не слышал телефон вчера вечером.', ['я', 'артикль', 'телефон', 'прошлой', 'ночью']),
      grammarExercise('past-simple-buy', 'She ___ a warm scarf at the market yesterday.', 'buy', ['bought'], 'Yesterday указывает на завершённое действие в прошлом. Вторая форма buy — bought.', 'купила', 'Вчера она купила тёплый шарф на рынке.', ['она', 'артикль', 'тёплый', 'шарф', 'на', 'артикль', 'рынке', 'вчера']),
      grammarExercise('past-simple-forget', 'Sorry, I completely ___ to reply to your message.', 'forget', ['forgot'], 'Речь о завершённом факте в прошлом. Вторая форма неправильного глагола forget — forgot.', 'забыл', 'Извини, я совсем забыл ответить на твоё сообщение.', ['извини', 'я', 'совсем', 'частица инфинитива', 'ответить', 'на', 'твоё', 'сообщение']),
      grammarExercise('past-simple-call', '___ you call the dentist this morning?', 'do / did', ['Did'], 'Вопрос о завершённом прошлом времени строится с помощью Did.', 'вспомогательный глагол', 'Ты звонил стоматологу сегодня утром?', ['ты', 'звонил', 'артикль', 'стоматологу', 'этим', 'утром']),
      grammarExercise('past-simple-meet', 'They ___ outside the theatre ten minutes before the play started.', 'meet', ['met'], 'Событие произошло в конкретный момент прошлого. Вторая форма meet — met.', 'встретились', 'Они встретились у театра за десять минут до начала спектакля.', ['они', 'снаружи', 'артикль', 'театра', 'десять', 'минут', 'до', 'артикль', 'спектакль', 'начался'])
    ]
  },
  {
    id: 'past-continuous',
    group: 'Времена',
    title: 'Past Continuous',
    level: 'A2',
    rule: 'Ставь was или were и глагол на -ing, чтобы показать, что действие шло в определённый момент в прошлом. Эта форма часто задаёт фон для короткого события в Past Simple.',
    examples: [
      ['I was reading when you called.', 'Я читал, когда ты позвонил.'],
      ['At six, they were still having dinner.', 'В шесть они всё ещё ужинали.']
    ],
    exercises: [
      grammarExercise('past-continuous-sleep', 'I ___ when the alarm went off.', 'sleep', ['was sleeping'], 'К моменту, когда сработал будильник, сон уже продолжался. С I ставим was.', 'спал', 'Я спал, когда сработал будильник.', ['я', 'когда', 'артикль', 'будильник', 'сработал', 'часть went off']),
      grammarExercise('past-continuous-play', 'When I opened the door, the children ___ chess.', 'play', ['were playing'], 'К моменту открытия двери дети уже играли. С the children ставим were.', 'играли', 'Когда я открыл дверь, дети играли в шахматы.', ['когда', 'я', 'открыл', 'артикль', 'дверь', 'артикль', 'дети', 'шахматы']),
      grammarExercise('past-continuous-listen', 'He missed the announcement because he ___ to the radio at the time.', 'not / listen', ['was not listening', "wasn't listening"], 'At the time указывает на тот момент в прошлом. С he ставим was not listening.', 'не слушал', 'Он пропустил объявление, потому что в тот момент не слушал радио.', ['он', 'пропустил', 'артикль', 'объявление', 'потому что', 'он', 'предлог после listen', 'артикль', 'радио', 'в', 'артикль', 'время']),
      grammarExercise('past-continuous-cook', 'While I ___ pasta, the lights suddenly went out.', 'cook', ['was cooking'], 'While вводит фоновое длительное действие в прошлом. С I ставим was cooking.', 'готовил', 'Пока я готовил пасту, внезапно погас свет.', ['пока', 'я', 'пасту', 'артикль', 'свет', 'внезапно', 'погас', 'часть went out']),
      grammarExercise('past-continuous-drive', "At eight o'clock last night, we ___ through heavy fog.", 'drive', ['were driving'], 'Точное время в прошлом (at eight last night) задаёт действие в процессе. С we ставим were.', 'ехали', 'Вчера в восемь вечера мы ехали сквозь густой туман.', ['в', 'восемь', 'часов', 'прошлым', 'вечером', 'мы', 'через', 'густой', 'туман']),
      grammarExercise('past-continuous-walk', 'They ___ home along the river when the storm began.', 'walk', ['were walking'], 'Прогулка шла в момент начала грозы. С they используем were walking.', 'шли пешком', 'Они шли домой вдоль реки, когда началась гроза.', ['они', 'домой', 'вдоль', 'артикль', 'реки', 'когда', 'артикль', 'гроза', 'началась']),
      grammarExercise('past-continuous-study', 'She ___ for her exam at midnight, so she did not see your text.', 'study', ['was studying'], 'At midnight указывает на момент в прошлом, когда процесс был в разгаре.', 'готовилась', 'В полночь она готовилась к экзамену, поэтому не увидела твоё сообщение.', ['она', 'к', 'её', 'экзамену', 'в', 'полночь', 'поэтому', 'она', 'не', 'отрицание', 'видела', 'твоё', 'сообщение'])
    ]
  },
  {
    id: 'past-perfect',
    group: 'Времена',
    title: 'Past Perfect',
    level: 'B1',
    rule: 'Ставь had и третью форму глагола, чтобы показать, что одно действие уже произошло к другому моменту в прошлом. Позднее событие обычно стоит в Past Simple.',
    examples: [
      ['When I got to the station, the train had already left.', 'Когда я пришёл на вокзал, поезд уже ушёл.'],
      ["The shop was closed because the owner had gone home.", 'Магазин был закрыт, потому что владелец ушёл домой.']
    ],
    exercises: [
      grammarExercise('past-perfect-eat', 'By the time I arrived, everyone ___ dinner and was ready to leave.', 'already / eat', ['had already eaten'], 'Ужин закончился до моего прихода. Третья форма eat — eaten.', 'уже поужинал', 'К тому времени, как я пришёл, все уже поужинали и были готовы уходить.', ['к', 'артикль', 'времени', 'я', 'пришёл', 'все', 'ужин', 'и', 'были', 'готовы', 'частица инфинитива', 'уходить']),
      grammarExercise('past-perfect-see', 'It was her first time at the sea. Until then, she ___ the ocean.', 'never / see', ['had never seen'], 'Until then задаёт точку в прошлом. До неё у героини не было такого опыта.', 'никогда не видела', 'Она впервые приехала на море. До этого она никогда не видела океан.', ['это', 'был', 'её', 'первый', 'раз', 'на', 'артикль', 'море', 'до', 'того момента', 'она', 'артикль', 'океан']),
      grammarExercise('past-perfect-forget', 'When we reached the hotel, I realised that I ___ my passport at home.', 'forget', ['had forgotten'], 'Сначала паспорт остался дома, а позже я это заметил. Используем had forgotten.', 'забыл', 'Когда мы добрались до отеля, я понял, что забыл паспорт дома.', ['когда', 'мы', 'добрались', 'артикль', 'отеля', 'я', 'понял', 'что', 'я', 'мой', 'паспорт', 'в', 'доме']),
      grammarExercise('past-perfect-leave', 'We ran to the platform, but the express train ___.', 'already / leave', ['had already left'], 'Поезд ушёл раньше, чем мы добежали до платформы. Третья форма leave — left.', 'уже ушёл', 'Мы прибежали на платформу, но скорый поезд уже ушёл.', ['мы', 'прибежали', 'на', 'артикль', 'платформу', 'но', 'артикль', 'скорый', 'поезд']),
      grammarExercise('past-perfect-finish', 'Before the client called, the team ___ the revised draft.', 'finish', ['had finished'], 'Работа над черновиком завершилась до звонка клиента.', 'закончила', 'До звонка клиента команда уже закончила исправленный черновик.', ['до того как', 'артикль', 'клиент', 'позвонил', 'артикль', 'команда', 'артикль', 'исправленный', 'черновик']),
      grammarExercise('past-perfect-meet', 'He recognised her name even though they ___ in person before.', 'not / meet', ['had not met', "hadn't met"], 'Отрицание в Past Perfect показывает отсутствие опыта до прошлого момента.', 'не встречались', 'Он узнал её имя, хотя раньше они лично не встречались.', ['он', 'узнал', 'её', 'имя', 'даже', 'хотя', 'они', 'лично', 'человек', 'раньше']),
      grammarExercise('past-perfect-close', 'By the time we got to the pharmacy, it ___ for the evening.', 'close', ['had closed'], 'Аптека закрылась ещё до нашего прихода. Ставим had closed.', 'уже закрылась', 'К тому моменту, как мы дошли до аптеки, она уже закрылась на вечер.', ['к', 'артикль', 'времени', 'мы', 'добрались', 'до', 'артикль', 'аптеки', 'она', 'на', 'артикль', 'вечер'])
    ]
  },
  {
    id: 'past-perfect-continuous',
    group: 'Времена',
    title: 'Past Perfect Continuous',
    level: 'B2',
    rule: 'Форма had been + глагол на -ing показывает, как долго действие шло до определённого момента в прошлом. Она также помогает объяснить состояние человека или вещи в этот момент.',
    examples: [
      ['The ground was wet because it had been raining all night.', 'Земля была мокрой, потому что всю ночь шёл дождь.'],
      ["I'd been waiting for an hour when the bus finally came.", 'Я ждал уже час, когда автобус наконец приехал.']
    ],
    exercises: [
      grammarExercise('past-perfect-continuous-work', 'Before she finally rested, she ___ without a break for ten hours.', 'work', ['had been working'], 'Десятичасовая работа шла до того, как она наконец отдохнула.', 'работала', 'Прежде чем наконец отдохнуть, она работала без перерыва десять часов.', ['прежде чем', 'она', 'наконец', 'отдохнула', 'она', 'без', 'артикль', 'перерыва', 'в течение', 'десяти', 'часов']),
      grammarExercise('past-perfect-continuous-rain', 'The ground was soaked because it ___ all night and was still raining at sunrise.', 'rain', ['had been raining'], 'Подчёркиваем длительность дождя до указанного момента в прошлом.', 'шёл дождь', 'Земля промокла насквозь, потому что дождь шёл всю ночь и на рассвете всё ещё продолжался.', ['артикль', 'земля', 'была', 'промокшей', 'потому что', 'оно', 'всю', 'ночь', 'и', 'было', 'всё ещё', 'идущим дождём', 'на', 'рассвете']),
      grammarExercise('past-perfect-continuous-drive', 'He was exhausted. He ___ non-stop since five that morning.', 'drive', ['had been driving'], 'Длительный процесс до того момента объясняет, почему он был уставшим.', 'вёл машину', 'Он был без сил. Он ехал без остановок с пяти утра того дня.', ['он', 'был', 'вымотан', 'он', 'без', 'остановок', 'с', 'пяти', 'того', 'утра']),
      grammarExercise('past-perfect-continuous-wait', 'We ___ at the gate for forty minutes before the boarding began.', 'wait', ['had been waiting'], 'Ожидание длилось сорок минут до начала посадки в прошлом.', 'ждали', 'Мы ждали у выхода на посадку сорок минут, прежде чем началась посадка.', ['мы', 'у', 'артикль', 'выхода', 'в течение', 'сорока', 'минут', 'прежде чем', 'артикль', 'посадка', 'началась']),
      grammarExercise('past-perfect-continuous-run', 'Her knees ached because she ___ on steep trails all week.', 'run', ['had been running'], 'Боль в коленях в прошлом объясняется длительными пробежками до этого момента.', 'бегала', 'У неё болели колени, потому что всю неделю она бегала по крутым тропам.', ['её', 'колени', 'болели', 'потому что', 'она', 'по', 'крутым', 'тропам', 'всю', 'неделю']),
      grammarExercise('past-perfect-continuous-search', 'They ___ for the missing receipt for an hour when Tom spotted it under the sofa.', 'search', ['had been searching'], 'Поиски длились час до момента находки. Используем had been searching.', 'искали', 'Они уже час искали пропавший чек, когда Том заметил его под диваном.', ['они', 'предлог после search', 'артикль', 'пропавший', 'чек', 'в течение', 'артикль', 'часа', 'когда', 'Том', 'заметил', 'его', 'под', 'артикль', 'диваном']),
      grammarExercise('past-perfect-continuous-live', 'Before moving to Lyon, he ___ in Bristol for six years.', 'live', ['had been living'], 'Подчёркиваем шестилетнюю длительность проживания до переезда в прошлом.', 'жил', 'До переезда в Лион он жил в Бристоле шесть лет.', ['до', 'переезда', 'в', 'Лион', 'он', 'в', 'Бристоле', 'в течение', 'шести', 'лет'])
    ]
  },
  {
    id: 'future-simple',
    group: 'Времена',
    title: 'Future Simple',
    level: 'A2',
    rule: 'После will или will not ставь начальную форму глагола. Will подходит для предсказания, обещания, предложения помощи и решения, принятого в момент разговора.',
    examples: [
      ["I'll open the window.", 'Я открою окно.'],
      ["I think the exam will be easy.", 'Думаю, экзамен будет лёгким.']
    ],
    exercises: [
      grammarExercise('future-simple-carry', "That box looks heavy. Don't worry, I ___ it for you.", 'carry', ['will carry', "'ll carry"], 'Говорящий предлагает помощь в момент разговора. Здесь подходит will carry.', 'понесу', 'Эта коробка выглядит тяжёлой. Не переживай, я понесу её за тебя.', ['та', 'коробка', 'выглядит', 'тяжёлой', 'не', 'переживай', 'я', 'её', 'для', 'тебя']),
      grammarExercise('future-simple-be', 'I think the weather ___ better tomorrow.', 'be', ['will be'], 'I think вводит прогноз. После will используем начальную форму be.', 'будет', 'Думаю, завтра погода будет лучше.', ['я', 'думаю', 'артикль', 'погода', 'лучше', 'завтра']),
      grammarExercise('future-simple-tell', 'I promise I ___ anyone.', 'not / tell', ['will not tell', "won't tell"], 'В обещании с отрицанием используем will not или его сокращение won’t.', 'не расскажу', 'Обещаю, я никому не расскажу.', ['я', 'обещаю', 'я', 'никому']),
      grammarExercise('future-simple-help', 'You have so many bags. Wait here, I ___ you load the car.', 'help', ['will help', "'ll help"], 'Спонтанное предложение помощи выражается через will + начальную форму.', 'помогу', 'У тебя столько сумок. Подожди здесь, я помогу загрузить машину.', ['у тебя', 'есть', 'так', 'много', 'сумок', 'подожди', 'здесь', 'я', 'тебе', 'загрузить', 'артикль', 'машину']),
      grammarExercise('future-simple-rain', 'Look at those grey clouds. I expect it ___ later this afternoon.', 'rain', ['will rain', "'ll rain"], 'I expect вводит прогноз на будущее. После will ставим начальную форму rain.', 'пойдёт дождь', 'Посмотри на те серые тучи. Полагаю, позже днём пойдёт дождь.', ['посмотри', 'на', 'те', 'серые', 'тучи', 'я', 'полагаю', 'оно', 'позже', 'этим', 'днём']),
      grammarExercise('future-simple-forget', 'Write down the code, or you ___ it by Monday.', 'forget', ['will forget', "'ll forget"], 'Предсказание результата в будущем передаётся через will forget.', 'забудешь', 'Запиши код, иначе ты забудешь его к понедельнику.', ['запиши', 'часть write down', 'артикль', 'код', 'иначе', 'ты', 'его', 'к', 'понедельнику']),
      grammarExercise('future-simple-call', 'Do not stay up waiting. I ___ you as soon as I land.', 'call', ['will call', "'ll call"], 'Обещание позвонить в будущем оформляется с помощью will call.', 'позвоню', 'Не жди меня допоздна. Я позвоню, как только приземлюсь.', ['не', 'отрицание', 'оставайся', 'бодрствуя', 'в ожидании', 'я', 'тебе', 'как', 'только', 'как', 'я', 'приземлюсь'])
    ]
  },
  {
    id: 'future-continuous',
    group: 'Времена',
    title: 'Future Continuous',
    level: 'B1',
    rule: 'Форма will be + глагол на -ing подчёркивает действие, которое будет происходить в определённый момент в будущем.',
    examples: [
      ["This time tomorrow, we'll be flying to Rome.", 'Завтра в это время мы будем лететь в Рим.'],
      ["Don't call at nine. I'll be driving.", 'Не звони в девять. Я буду за рулём.']
    ],
    exercises: [
      grammarExercise('future-continuous-sleep', 'Please be quiet when you get home at midnight. I ___ then.', 'sleep', ['will be sleeping', "'ll be sleeping"], 'Когда собеседник вернётся, сон уже будет идти.', 'буду спать', 'Пожалуйста, веди себя тихо, когда вернёшься в полночь. Я тогда уже буду спать.', ['пожалуйста', 'будь', 'тихим', 'когда', 'ты', 'доберёшься', 'домой', 'в', 'полночь', 'я', 'тогда']),
      grammarExercise('future-continuous-work', 'At three tomorrow, we ___ on the report together.', 'work', ['will be working', "'ll be working"], 'At three tomorrow задаёт момент, в который работа будет в процессе.', 'будем работать', 'Завтра в три мы будем вместе работать над отчётом.', ['в', 'три', 'завтра', 'мы', 'над', 'артикль', 'отчётом', 'вместе']),
      grammarExercise('future-continuous-drive', 'Do not call us at ten. We ___ through the mountains then.', 'drive', ['will be driving', "'ll be driving"], 'В десять поездка будет в процессе. Ставим will be driving.', 'будем ехать', 'Не звони нам в десять. В это время мы будем ехать через горы.', ['не', 'отрицание', 'звони', 'нам', 'в', 'десять', 'мы', 'через', 'артикль', 'горы', 'тогда']),
      grammarExercise('future-continuous-fly', 'This time next Friday, they ___ over the Alps.', 'fly', ['will be flying', "'ll be flying"], 'This time next Friday обозначает конкретный момент в будущем, когда полёт будет в процессе.', 'будут лететь', 'В следующую пятницу в это время они будут лететь над Альпами.', ['в это', 'время', 'в следующую', 'пятницу', 'они', 'над', 'артикль', 'Альпами']),
      grammarExercise('future-continuous-wait', 'When your train arrives, I ___ right outside the main entrance.', 'wait', ['will be waiting', "'ll be waiting"], 'Ожидание будет идти в момент прибытия поезда.', 'буду ждать', 'Когда прибудет твой поезд, я буду ждать прямо у главного входа.', ['когда', 'твой', 'поезд', 'прибудет', 'я', 'прямо', 'снаружи', 'артикль', 'главного', 'входа']),
      grammarExercise('future-continuous-cook', 'Come around seven if you like. I ___ soup by then.', 'cook', ['will be cooking', "'ll be cooking"], 'К семи часам готовка уже будет в самом разгаре.', 'буду готовить', 'Заходи около семи, если хочешь. Я к тому времени буду готовить суп.', ['приходи', 'около', 'семи', 'если', 'ты', 'хочешь', 'я', 'суп', 'к', 'тому времени']),
      grammarExercise('future-continuous-study', 'At nine tomorrow morning, Marta ___ in the quiet reading room.', 'study', ['will be studying', "'ll be studying"], 'Точное время завтра утром требует Future Continuous.', 'будет заниматься', 'Завтра в девять утра Марта будет заниматься в тихом читальном зале.', ['в', 'девять', 'завтра', 'утром', 'Марта', 'в', 'артикль', 'тихом', 'читальном', 'зале'])
    ]
  },
  {
    id: 'future-perfect',
    group: 'Времена',
    title: 'Future Perfect',
    level: 'B2',
    rule: 'Используй will have и третью форму глагола, когда смотришь из будущего на результат, который уже будет достигнут к определённому сроку. Срок часто вводит by.',
    examples: [
      ["By Friday, we'll have sent all the invitations.", 'К пятнице мы уже разошлём все приглашения.'],
      ['By the time you get here, the shop will have closed.', 'К тому моменту, как ты сюда доберёшься, магазин уже закроется.']
    ],
    exercises: [
      grammarExercise('future-perfect-finish', 'By the time you get home, we ___ dinner and washed the dishes.', 'finish', ['will have finished', "'ll have finished"], 'К моменту возвращения оба действия завершатся. Will have относится и к finished, и к washed.', 'уже закончим', 'К тому моменту, как ты придёшь домой, мы уже поужинаем и помоем посуду.', ['к', 'артикль', 'времени', 'ты', 'доберёшься', 'домой', 'мы', 'ужин', 'и', 'помыли', 'артикль', 'посуду']),
      grammarExercise('future-perfect-read', 'At the end of the month, I ___ all twelve chapters.', 'read', ['will have read', "'ll have read"], 'Речь о количестве уже прочитанных глав к концу месяца.', 'прочитаю', 'К концу месяца я уже прочитаю все двенадцать глав.', ['в', 'артикль', 'конце', 'предлог', 'артикль', 'месяца', 'я', 'все', 'двенадцать', 'глав']),
      grammarExercise('future-perfect-save', 'By December, they ___ enough money to move.', 'save', ['will have saved', "'ll have saved"], 'К декабрю накопленная сумма уже будет достаточной для переезда.', 'накопят', 'К декабрю они уже накопят достаточно денег для переезда.', ['к', 'декабрю', 'они', 'достаточно', 'денег', 'чтобы', 'переехать']),
      grammarExercise('future-perfect-send', "By five o'clock today, I ___ every invoice on the list.", 'send', ['will have sent', "'ll have sent"], "By five o'clock задаёт крайний срок, к которому все счета уже будут отправлены.", 'отправлю', 'К пяти часам сегодня я уже отправлю каждый счёт из списка.', ['к', 'пяти', 'часам', 'сегодня', 'я', 'каждый', 'счёт', 'в', 'артикль', 'списке']),
      grammarExercise('future-perfect-build', 'By next autumn, the city ___ the new footbridge over the canal.', 'build', ['will have built'], 'К следующей осени строительство завершится. Третья форма build — built.', 'построит', 'К следующей осени город уже построит новый пешеходный мост через канал.', ['к', 'следующей', 'осени', 'артикль', 'город', 'артикль', 'новый', 'пешеходный мост', 'через', 'артикль', 'канал']),
      grammarExercise('future-perfect-land', 'Do not worry about the delay. Our flight ___ before noon.', 'land', ['will have landed'], 'Before noon задаёт будущую границу, к которой самолёт уже сядет.', 'уже приземлится', 'Не волнуйся из-за задержки. Наш рейс уже приземлится до полудня.', ['не', 'отрицание', 'волнуйся', 'о', 'артикль', 'задержке', 'наш', 'рейс', 'до', 'полудня']),
      grammarExercise('future-perfect-paint', 'By Sunday evening, we ___ both bedrooms.', 'paint', ['will have painted', "'ll have painted"], 'К вечеру воскресенья результат уже будет готов: обе спальни будут покрашены.', 'покрасим', 'К вечеру воскресенья мы уже покрасим обе спальни.', ['к', 'воскресенью', 'вечеру', 'мы', 'обе', 'спальни'])
    ]
  },
  {
    id: 'future-perfect-continuous',
    group: 'Времена',
    title: 'Future Perfect Continuous',
    level: 'B2',
    rule: 'Форма will have been + глагол на -ing показывает, сколько времени будет длиться процесс к выбранному моменту в будущем. Здесь важна длительность действия.',
    examples: [
      ["By July, I'll have been working here for five years.", 'К июлю исполнится пять лет с тех пор, как я здесь работаю.'],
      ['At noon, they will have been hiking for six hours.', 'К полудню они будут идти уже шесть часов.']
    ],
    exercises: [
      grammarExercise('future-perfect-continuous-study', 'By the time the library closes, she ___ for six hours straight.', 'study', ['will have been studying', "'ll have been studying"], 'Отсчитываем шесть часов непрерывной учёбы к моменту закрытия библиотеки.', 'будет учиться', 'К моменту закрытия библиотеки она будет заниматься уже шесть часов подряд.', ['к', 'артикль', 'времени', 'артикль', 'библиотека', 'закроется', 'она', 'в течение', 'шести', 'часов', 'подряд']),
      grammarExercise('future-perfect-continuous-wait', 'When the next bus comes, we ___ in the cold for an hour.', 'wait', ['will have been waiting', "'ll have been waiting"], 'Продолжительность ожидания измеряется к будущему моменту приезда автобуса.', 'будем ждать', 'Когда приедет следующий автобус, мы будем ждать на холоде уже целый час.', ['когда', 'артикль', 'следующий', 'автобус', 'приедет', 'мы', 'на', 'артикль', 'холоде', 'в течение', 'артикль', 'часа']),
      grammarExercise('future-perfect-continuous-drive', 'At noon, I ___ without a break for four hours.', 'drive', ['will have been driving', "'ll have been driving"], 'К полудню вождение будет длиться уже четыре часа.', 'буду за рулём', 'К полудню я буду за рулём без перерыва уже четыре часа.', ['в', 'полдень', 'я', 'без', 'артикль', 'перерыва', 'в течение', 'четырёх', 'часов']),
      grammarExercise('future-perfect-continuous-work', 'By next April, Nora ___ at this studio for five years.', 'work', ['will have been working'], 'К апрелю исполнится пять лет с начала её работы здесь.', 'будет работать', 'К следующему апрелю Нора будет работать в этой студии уже пять лет.', ['к', 'следующему', 'апрелю', 'Нора', 'в', 'этой', 'студии', 'в течение', 'пяти', 'лет']),
      grammarExercise('future-perfect-continuous-hike', 'By sunset, the group ___ along the ridge for seven hours.', 'hike', ['will have been hiking'], 'Подчёркиваем общую длительность похода к закату.', 'будет идти', 'К закату группа будет идти вдоль хребта уже семь часов.', ['к', 'закату', 'артикль', 'группа', 'вдоль', 'артикль', 'хребта', 'в течение', 'семи', 'часов']),
      grammarExercise('future-perfect-continuous-teach', 'In September, Professor Lin ___ physics here for twenty years.', 'teach', ['will have been teaching'], 'Измеряем двадцатилетнюю длительность преподавания к будущей дате.', 'будет преподавать', 'В сентябре исполнится двадцать лет, как профессор Лин преподаёт здесь физику.', ['в', 'сентябре', 'профессор', 'Лин', 'физику', 'здесь', 'в течение', 'двадцати', 'лет']),
      grammarExercise('future-perfect-continuous-live', 'By March, we ___ in this flat for a full decade.', 'live', ['will have been living', "'ll have been living"], 'К марту наберётся десять лет проживания в этой квартире.', 'будем жить', 'К марту мы будем жить в этой квартире ровно десять лет.', ['к', 'марту', 'мы', 'в', 'этой', 'квартире', 'в течение', 'артикль', 'полного', 'десятилетия'])
    ]
  },
  {
    id: 'zero-conditional',
    group: 'Условные предложения',
    title: 'Zero Conditional',
    level: 'A2',
    rule: 'Для закономерностей, привычных результатов и фактов ставь Present Simple в обеих частях. If можно заменить на when, если имеется в виду «всякий раз, когда».',
    examples: [
      ['If water freezes, it turns into ice.', 'Когда вода замерзает, она превращается в лёд.'],
      ['If I work late, I take the bus home.', 'Когда я работаю допоздна, я еду домой на автобусе.']
    ],
    exercises: [
      grammarExercise('zero-conditional-melt', 'If you heat ice, it ___.', 'melt', ['melts'], 'Это общий факт. С it ставим melts в Present Simple.', 'тает', 'Если нагреть лёд, он тает.', ['если', 'ты', 'нагреваешь', 'лёд', 'он']),
      grammarExercise('zero-conditional-turn', 'Whenever this room gets hot, the fan ___ on automatically.', 'turn', ['turns'], 'Whenever обозначает привычный результат. У глагола появляется окончание -s.', 'включается', 'Всякий раз, когда в комнате становится жарко, вентилятор включается автоматически.', ['всякий раз', 'эта', 'комната', 'становится', 'жаркой', 'артикль', 'вентилятор', 'часть turn on', 'автоматически']),
      grammarExercise('zero-conditional-get', 'If plants ___ enough light, they often grow slowly.', 'not / get', ['do not get', "don't get"], 'Это закономерность. С plants в отрицании используем do not get.', 'не получают', 'Если растения не получают достаточно света, они часто растут медленно.', ['если', 'растения', 'достаточно', 'света', 'они', 'часто', 'растут', 'медленно']),
      grammarExercise('zero-conditional-freeze', 'If water drops below zero degrees, it ___.', 'freeze', ['freezes'], 'Физическая закономерность передаётся через Present Simple в обеих частях.', 'замерзает', 'Если температура воды падает ниже нуля градусов, она замерзает.', ['если', 'вода', 'падает', 'ниже', 'нуля', 'градусов', 'она']),
      grammarExercise('zero-conditional-press', 'If you ___ this red button, the machine stops immediately.', 'press', ['press'], 'Инструкция описывает постоянный результат. После if ставим Present Simple.', 'нажимаешь', 'Если нажать эту красную кнопку, машина немедленно останавливается.', ['если', 'ты', 'эту', 'красную', 'кнопку', 'артикль', 'машина', 'останавливается', 'немедленно']),
      grammarExercise('zero-conditional-skip', 'When I skip breakfast, I always ___ a headache by noon.', 'get', ['get'], 'Привычный повторяющийся результат выражается через Present Simple.', 'получаю', 'Когда я пропускаю завтрак, у меня всегда к полудню болит голова.', ['когда', 'я', 'пропускаю', 'завтрак', 'я', 'всегда', 'артикль', 'головную боль', 'к', 'полудню']),
      grammarExercise('zero-conditional-mix', 'If you mix blue and yellow paint, you ___ green.', 'get', ['get'], 'Это неизменное правило смешивания цветов. В обеих частях используется Present Simple.', 'получаешь', 'Если смешать синюю и жёлтую краски, получится зелёный цвет.', ['если', 'ты', 'смешиваешь', 'синюю', 'и', 'жёлтую', 'краску', 'ты', 'зелёный'])
    ]
  },
  {
    id: 'first-conditional',
    group: 'Условные предложения',
    title: 'First Conditional',
    level: 'A2',
    rule: 'Для реального будущего условия обычно ставь Present Simple после if и will + начальную форму в части с результатом. If обозначает условие, о котором ещё неизвестно, сбудется ли оно.',
    examples: [
      ["If it rains tomorrow, we'll stay home.", 'Если завтра пойдёт дождь, мы останемся дома.'],
      ["You'll miss the bus if you don't hurry.", 'Ты опоздаешь на автобус, если не поторопишься.']
    ],
    exercises: [
      grammarExercise('first-conditional-finish', "If she ___ early tomorrow, we'll have dinner together.", 'finish', ['finishes'], 'В части с if достаточно Present Simple, хотя речь о завтрашнем дне.', 'закончит', 'Если она завтра закончит пораньше, мы поужинаем вместе.', ['если', 'она', 'рано', 'завтра', 'мы', 'поужинаем', 'ужин', 'вместе']),
      grammarExercise('first-conditional-win', 'If our team ___ tonight, they will play in the final.', 'win', ['wins'], 'С our team в этой фразе используем глагол в единственном числе. После if ставим Present Simple.', 'выиграет', 'Если наша команда сегодня победит, она сыграет в финале.', ['если', 'наша', 'команда', 'сегодня вечером', 'они', 'будущее время', 'сыграют', 'в', 'артикль', 'финале']),
      grammarExercise('first-conditional-hurry', "If you ___, you'll miss the last train tonight.", 'not / hurry', ['do not hurry', "don't hurry"], 'Условие стоит в Present Simple. Для you отрицание образуется через do not.', 'не поторопишься', 'Если ты не поторопишься, то опоздаешь сегодня на последний поезд.', ['если', 'ты', 'ты', 'опоздаешь на', 'артикль', 'последний', 'поезд', 'сегодня вечером']),
      grammarExercise('first-conditional-stay', 'If it rains on Saturday, we ___ inside and play board games.', 'stay', ['will stay', "'ll stay"], 'После реального условия в Present Simple результат выражаем через will + stay.', 'останемся', 'Если в субботу пойдёт дождь, мы останемся дома и поиграем в настольные игры.', ['если', 'оно', 'пойдёт дождь', 'в', 'субботу', 'мы', 'внутри', 'и', 'поиграем', 'настольные', 'игры']),
      grammarExercise('first-conditional-miss', 'We will be late for the ferry if the traffic ___ bad.', 'be', ['is'], 'В придаточном с if не ставим will: с the traffic нужна форма Present Simple is.', 'будет', 'Мы опоздаем на паром, если движение будет плотным.', ['мы', 'будущее время', 'быть', 'опоздавшими', 'на', 'артикль', 'паром', 'если', 'артикль', 'движение', 'плохим']),
      grammarExercise('first-conditional-call', 'If you ___ me when you reach the station, I will meet you outside.', 'call', ['call'], 'После if ставим Present Simple даже для будущего действия.', 'позвонишь', 'Если позвонишь мне, когда доедешь до вокзала, я встречу тебя у входа.', ['если', 'ты', 'мне', 'когда', 'ты', 'доберёшься', 'артикль', 'вокзала', 'я', 'будущее время', 'встречу', 'тебя', 'снаружи']),
      grammarExercise('first-conditional-book', 'If they ___ tickets soon, the concert will sell out.', 'not / book', ['do not book', "don't book"], 'В отрицательном условии после if с they используем do not book.', 'не забронируют', 'Если они скоро не забронируют билеты, все места на концерт раскупят.', ['если', 'они', 'билеты', 'скоро', 'артикль', 'концерт', 'будущее время', 'распродастся', 'часть sell out'])
    ]
  },
  {
    id: 'second-conditional',
    group: 'Условные предложения',
    title: 'Second Conditional',
    level: 'B1',
    rule: 'Для воображаемой ситуации сейчас или в будущем ставь Past Simple после if и would + начальную форму в части с результатом. В условной конструкции с be форма were подходит для всех лиц.',
    examples: [
      ["If I had more time, I'd learn to play the guitar.", 'Если бы у меня было больше времени, я бы научился играть на гитаре.'],
      ["If I were you, I'd take the earlier train.", 'На твоём месте я бы поехал на поезде пораньше.']
    ],
    exercises: [
      grammarExercise('second-conditional-afford', 'If we ___ a bigger flat, we would move this year.', 'can / afford', ['could afford'], 'После if форма could показывает воображаемую возможность.', 'могли бы позволить', 'Если бы мы могли позволить себе квартиру побольше, мы бы переехали в этом году.', ['если', 'мы', 'артикль', 'большую', 'квартиру', 'мы', 'бы', 'переехали', 'в этом', 'году']),
      grammarExercise('second-conditional-buy', 'If I had enough money, I ___ that painting.', 'buy', ['would buy', "'d buy"], 'Воображаемый результат образуется через would + buy.', 'купил бы', 'Если бы у меня хватило денег, я бы купил ту картину.', ['если', 'я', 'имел', 'достаточно', 'денег', 'я', 'ту', 'картину']),
      grammarExercise('second-conditional-be', 'If she ___ here now, she would know what to do.', 'be', ['were', 'was'], 'Were — нейтральный учебный вариант для воображаемого условия. Was тоже встречается в разговорной речи.', 'была бы', 'Если бы она была сейчас здесь, она бы знала, что делать.', ['если', 'она', 'здесь', 'сейчас', 'она', 'бы', 'знала', 'что', 'частица инфинитива', 'делать']),
      grammarExercise('second-conditional-have', 'If I ___ fewer meetings, I would finish the design today.', 'have', ['had'], 'Для нереального условия в настоящем после if ставим Past Simple — had.', 'было бы', 'Если бы у меня было меньше встреч, я бы закончил макет сегодня.', ['если', 'я', 'меньше', 'встреч', 'я', 'бы', 'закончил', 'артикль', 'макет', 'сегодня']),
      grammarExercise('second-conditional-live', 'If they lived near the coast, they ___ every morning.', 'swim', ['would swim', "'d swim"], 'Воображаемый результат передаётся через would + начальную форму swim.', 'плавали бы', 'Если бы они жили у побережья, они бы плавали каждое утро.', ['если', 'они', 'жили', 'возле', 'артикль', 'побережья', 'они', 'каждое', 'утро']),
      grammarExercise('second-conditional-work', 'If he ___ on weekends, he would spend more time outdoors.', 'not / work', ['did not work', "didn't work"], 'Отрицание в Past Simple после if образуется через did not + начальную форму.', 'не работал бы', 'Если бы он не работал по выходным, он проводил бы больше времени на свежем воздухе.', ['если', 'он', 'по', 'выходным', 'он', 'бы', 'проводил', 'больше', 'времени', 'на улице']),
      grammarExercise('second-conditional-know', 'What would you say if you ___ the real reason?', 'know', ['knew'], 'В условной части Second Conditional нужна вторая форма глагола: know → knew.', 'знал бы', 'Что бы ты сказал, если бы знал настоящую причину?', ['что', 'бы', 'ты', 'сказал', 'если', 'ты', 'артикль', 'настоящую', 'причину'])
    ]
  },
  {
    id: 'third-conditional',
    group: 'Условные предложения',
    title: 'Third Conditional',
    level: 'B2',
    rule: 'Для воображаемой альтернативы в прошлом ставь had + третью форму после if. Результат выражай через would have + третью форму глагола.',
    examples: [
      ['If we had left earlier, we would have caught the train.', 'Если бы мы вышли раньше, то успели бы на поезд.'],
      ["I would've stayed if I'd known you were coming.", 'Я бы остался, если бы знал, что ты придёшь.']
    ],
    exercises: [
      grammarExercise('third-conditional-check', 'If I ___ the address, I would have found the building yesterday.', 'check', ['had checked', "'d checked"], 'В воображаемом условии про вчера используем had checked.', 'проверил бы', 'Если бы я проверил адрес, я бы вчера нашёл это здание.', ['если', 'я', 'артикль', 'адрес', 'я', 'бы', 'вспомогательный глагол', 'нашёл', 'артикль', 'здание', 'вчера']),
      grammarExercise('third-conditional-avoid', 'If we had taken the other road, we ___ the traffic jam.', 'avoid', ['would have avoided', "would've avoided", "'d have avoided"], 'Прошлый результат, который не случился, выражается через would have avoided.', 'избежали бы', 'Если бы мы поехали другой дорогой, мы бы избежали пробки.', ['если', 'мы', 'вспомогательный глагол', 'выбрали', 'артикль', 'другую', 'дорогу', 'мы', 'артикль', 'дорожную', 'пробку']),
      grammarExercise('third-conditional-forget', "If she ___ her umbrella, she wouldn't have got wet on the way home.", 'not / forget', ['had not forgotten', "hadn't forgotten"], 'Условие в прошлом ставим в отрицательную форму Past Perfect.', 'не забыла бы', 'Если бы она не забыла зонт, она бы не промокла по дороге домой.', ['если', 'она', 'её', 'зонт', 'она', 'не бы', 'вспомогательный глагол', 'промокла', 'мокрой', 'по', 'артикль', 'дороге', 'домой']),
      grammarExercise('third-conditional-leave', 'If we ___ ten minutes earlier, we would have caught the ferry.', 'leave', ['had left', "'d left"], 'Несбывшееся условие в прошлом требует had + третьей формы left.', 'вышли бы', 'Если бы мы вышли на десять минут раньше, то успели бы на паром.', ['если', 'мы', 'десять', 'минут', 'раньше', 'мы', 'бы', 'вспомогательный глагол', 'успели на', 'артикль', 'паром']),
      grammarExercise('third-conditional-tell', 'If you had told me about the delay, I ___ at the station so early.', 'not / wait', ['would not have waited', "wouldn't have waited"], 'Отрицательный нереальный результат в прошлом строится через would not have + V3.', 'не ждал бы', 'Если бы ты сказал мне о задержке, я бы не ждал на вокзале так рано.', ['если', 'ты', 'вспомогательный глагол', 'сказал', 'мне', 'о', 'артикль', 'задержке', 'я', 'на', 'артикль', 'вокзале', 'так', 'рано']),
      grammarExercise('third-conditional-study', 'He would have passed the test if he ___ the last chapter.', 'study', ['had studied', "'d studied"], 'Условие относится к прошлому экзамену, поэтому после if нужен Past Perfect.', 'выучил бы', 'Он бы сдал тест, если бы выучил последнюю главу.', ['он', 'бы', 'вспомогательный глагол', 'сдал', 'артикль', 'тест', 'если', 'он', 'артикль', 'последнюю', 'главу']),
      grammarExercise('third-conditional-miss', 'If they had set an alarm, they ___ the morning train.', 'not / miss', ['would not have missed', "wouldn't have missed"], 'Воображаемый исход в прошлом выражается через would not have missed.', 'не пропустили бы', 'Если бы они поставили будильник, они бы не пропустили утренний поезд.', ['если', 'они', 'вспомогательный глагол', 'поставили', 'артикль', 'будильник', 'они', 'артикль', 'утренний', 'поезд'])
    ]
  },
  {
    id: 'mixed-conditional',
    group: 'Условные предложения',
    title: 'Mixed Conditional',
    level: 'B2',
    rule: 'В смешанном условном разные части относятся к разному времени. Если прошлая причина даёт воображаемый результат сейчас, ставь had + третью форму после if и would + начальную форму в результате. Для воображаемой нынешней причины с прошлым результатом используй Past Simple и would have + третью форму.',
    examples: [
      ["If I'd gone to bed earlier, I wouldn't be so tired now.", 'Если бы я раньше лёг спать, сейчас я бы так не устал.'],
      ["If I were more organised, I wouldn't have missed yesterday's deadline.", 'Если бы я был организованнее, то не пропустил бы вчерашний срок.']
    ],
    exercises: [
      grammarExercise('mixed-conditional-live', 'If I had accepted that job last year, I ___ in Berlin now.', 'live', ['would live', 'would be living', "'d live", "'d be living"], 'Условие относится к прошлому году, а воображаемый результат — к настоящему.', 'жил бы', 'Если бы я принял ту работу в прошлом году, сейчас я бы жил в Берлине.', ['если', 'я', 'вспомогательный глагол', 'принял', 'ту', 'работу', 'в прошлом', 'году', 'я', 'в', 'Берлине', 'сейчас']),
      grammarExercise('mixed-conditional-book', 'If we ___ a room yesterday, we would have somewhere to stay tonight.', 'book', ['had booked', "'d booked"], 'Вчерашнее условие требует Past Perfect. Результат относится к сегодняшнему вечеру.', 'забронировали бы', 'Если бы мы вчера забронировали номер, нам было бы где переночевать сегодня.', ['если', 'мы', 'артикль', 'номер', 'вчера', 'мы', 'бы', 'имели', 'где-нибудь', 'частица инфинитива', 'остановиться', 'сегодня вечером']),
      grammarExercise('mixed-conditional-leave', 'If Maya were less forgetful, she ___ her phone on the bus yesterday.', 'not / leave', ['would not have left', "wouldn't have left", "'d not have left"], 'Рассеянность описывает нынешнее качество Майи. Результат относится к вчерашнему дню.', 'не оставила бы', 'Если бы Майя была менее рассеянной, она бы не оставила вчера телефон в автобусе.', ['если', 'Майя', 'была бы', 'менее', 'рассеянной', 'она', 'её', 'телефон', 'в', 'артикль', 'автобусе', 'вчера']),
      grammarExercise('mixed-conditional-sleep', 'If you had gone to bed earlier last night, you ___ so tired now.', 'not / be', ['would not be', "wouldn't be"], 'Прошлая причина даёт результат в настоящем (now), поэтому ставим would not be.', 'не был бы', 'Если бы ты лёг спать пораньше вчера, сейчас ты бы не был таким уставшим.', ['если', 'ты', 'вспомогательный глагол', 'лёг', 'в', 'кровать', 'раньше', 'прошлой', 'ночью', 'ты', 'таким', 'уставшим', 'сейчас']),
      grammarExercise('mixed-conditional-speak', 'If he spoke French fluently, he ___ that guide job last month.', 'get', ['would have got', 'would have gotten', "would've got"], 'Постоянное качество сейчас (spoke) связано с прошлым результатом (last month) через would have + V3.', 'получил бы', 'Если бы он свободно говорил по-французски, он бы получил ту работу гида в прошлом месяце.', ['если', 'он', 'говорил бы', 'по-французски', 'бегло', 'он', 'ту', 'гида', 'работу', 'в прошлом', 'месяце']),
      grammarExercise('mixed-conditional-umbrella', 'If we ___ the forecast this morning, we would not be soaked right now.', 'check', ['had checked', "'d checked"], 'Прошлое условие (this morning) с результатом сейчас требует had checked.', 'проверили бы', 'Если бы мы утром посмотрели прогноз, мы бы сейчас не промокли насквозь.', ['если', 'мы', 'артикль', 'прогноз', 'этим', 'утром', 'мы', 'бы', 'не', 'были', 'промокшими', 'прямо', 'сейчас']),
      grammarExercise('mixed-conditional-save', 'If she had saved part of her bonus, she ___ stressed about rent today.', 'not / feel', ['would not feel', "wouldn't feel"], 'Результат относится к сегодняшнему дню (today), поэтому используем would not feel.', 'не переживала бы', 'Если бы она отложила часть премии, сегодня она бы не переживала из-за аренды.', ['если', 'она', 'вспомогательный глагол', 'отложила', 'часть', 'предлог', 'её', 'премии', 'она', 'в стрессе', 'из-за', 'аренды', 'сегодня'])
    ]
  },
  {
    id: 'articles',
    group: 'Другие правила',
    title: 'Артикли a, an и the',
    level: 'A1',
    rule: 'С исчисляемым существительным в единственном числе a или an обозначает один предмет без уточнения. Выбор между a и an зависит от следующего звука. The указывает на конкретный предмет, который собеседник может определить.',
    examples: [
      ['I bought a book. The book was for my sister.', 'Я купил книгу. Эта книга была для моей сестры.'],
      ['It took an hour to get there.', 'Дорога туда заняла час.']
    ],
    exercises: [
      grammarExercise('articles-umbrella', "It's raining and I don't have ___ umbrella.", 'a / an / the', ['an'], 'Umbrella начинается с гласного звука и обозначает любой зонт.', 'неопределённый артикль', 'Идёт дождь, а у меня нет зонта.', ['сейчас', 'идёт дождь', 'и', 'я', 'не', 'имею', 'зонта']),
      grammarExercise('articles-university', 'Lea wants to study at ___ university. She has not chosen one yet.', 'a / an / the', ['a'], 'University начинается со звука /j/, как слово yes. Конкретный университет ещё не выбран.', 'неопределённый артикль', 'Лея хочет учиться в университете. Она ещё не выбрала какой.', ['Лея', 'хочет', 'частица инфинитива', 'учиться', 'в', 'университете', 'она', 'вспомогательный глагол', 'не', 'выбрала', 'один', 'пока']),
      grammarExercise('articles-ticket', 'I had two things in my pocket, a ticket and a coin. I gave ___ ticket to the driver.', 'a / an / the', ['the'], 'Имеется в виду билет, который уже упомянут в предыдущем предложении.', 'определённый артикль', 'В кармане у меня лежали две вещи: билет и монета. Я отдал билет водителю.', ['я', 'имел', 'две', 'вещи', 'в', 'моём', 'кармане', 'артикль', 'билет', 'и', 'артикль', 'монету', 'я', 'отдал', 'билет', 'предлог направления', 'артикль', 'водителю']),
      grammarExercise('articles-hour', 'We waited for almost ___ hour before the gate opened.', 'a / an / the', ['an'], 'В слове hour буква h не произносится, слово начинается с гласного звука.', 'неопределённый артикль', 'Мы ждали почти час, прежде чем открылся выход.', ['мы', 'ждали', 'в течение', 'почти', 'часа', 'прежде чем', 'артикль', 'выход', 'открылся']),
      grammarExercise('articles-moon', 'Look up! ___ moon is unusually bright tonight.', 'a / an / the', ['The'], 'Луна — единственный в своём роде объект, поэтому нужен определённый артикль The.', 'определённый артикль', 'Посмотри вверх! Луна сегодня необычно яркая.', ['посмотри', 'вверх', 'луна', 'глагол-связка', 'необычно', 'яркая', 'сегодня вечером']),
      grammarExercise('articles-honest', 'Thank you for giving me ___ honest answer.', 'a / an / the', ['an'], 'В слове honest начальная h немая, поэтому перед гласным звуком ставим an.', 'неопределённый артикль', 'Спасибо за честный ответ.', ['спасибо', 'тебе', 'за', 'то что дал', 'мне', 'честный', 'ответ']),
      grammarExercise('articles-coffee', 'Could you pass me ___ blue mug on the top shelf?', 'a / an / the', ['the'], 'Речь о конкретной синей кружке на верхней полке, которую собеседник сразу опознает.', 'определённый артикль', 'Можешь передать мне ту синюю кружку с верхней полки?', ['мог бы', 'ты', 'передать', 'мне', 'синюю', 'кружку', 'на', 'артикль', 'верхней', 'полке'])
    ]
  },
  {
    id: 'comparison',
    group: 'Другие правила',
    title: 'Сравнительная и превосходная степень',
    level: 'A2',
    rule: 'К коротким прилагательным обычно добавляй -er для сравнения и -est для превосходной степени. С длинными прилагательными используй more и most. У некоторых слов есть особые формы, например good → better → best.',
    examples: [
      ['This bag is lighter than mine.', 'Эта сумка легче моей.'],
      ['That was the most interesting part.', 'Это была самая интересная часть.']
    ],
    exercises: [
      grammarExercise('comparison-heavy', 'The blue suitcase is ___ than the red one.', 'heavy', ['heavier'], 'Than указывает на сравнение. В конце heavy буква y меняется на i перед -er.', 'тяжелее', 'Синий чемодан тяжелее красного.', ['артикль', 'синий', 'чемодан', 'глагол-связка', 'чем', 'артикль', 'красный', 'экземпляр']),
      grammarExercise('comparison-expensive', 'This is the ___ restaurant in town.', 'expensive', ['most expensive'], 'Для превосходной степени длинного прилагательного ставим most. The уже дано.', 'самый дорогой', 'Это самый дорогой ресторан в городе.', ['это', 'глагол-связка', 'артикль', 'ресторан', 'в', 'городе']),
      grammarExercise('comparison-good', 'Your score today is ___ than yesterday.', 'good', ['better'], 'У good особая сравнительная форма better.', 'лучше', 'Твой результат сегодня лучше, чем вчера.', ['твой', 'результат', 'сегодня', 'глагол-связка', 'чем', 'вчера']),
      grammarExercise('comparison-fast', 'The morning express is much ___ than the local bus.', 'fast', ['faster'], 'К короткому прилагательному fast в сравнительной степени добавляем -er.', 'быстрее', 'Утренний экспресс намного быстрее местного автобуса.', ['артикль', 'утренний', 'экспресс', 'глагол-связка', 'намного', 'чем', 'артикль', 'местный', 'автобус']),
      grammarExercise('comparison-bad', 'Today was the ___ storm of the entire winter.', 'bad', ['worst'], 'У bad особая превосходная форма — worst. Артикль the уже стоит перед пропуском.', 'самая сильная', 'Сегодня была самая сильная буря за всю зиму.', ['сегодня', 'была', 'артикль', 'буря', 'за', 'артикль', 'всю', 'зиму']),
      grammarExercise('comparison-interesting', 'The second lecture was ___ than the first one.', 'interesting', ['more interesting'], 'Для сравнения длинного прилагательного interesting используем more.', 'интереснее', 'Вторая лекция была интереснее первой.', ['артикль', 'вторая', 'лекция', 'была', 'чем', 'артикль', 'первая', 'лекция']),
      grammarExercise('comparison-far', 'Our new office is ___ from the station than the old one.', 'far', ['farther', 'further'], 'У far сравнительная степень образуется особо: farther или further.', 'дальше', 'Наш новый офис дальше от вокзала, чем старый.', ['наш', 'новый', 'офис', 'глагол-связка', 'от', 'артикль', 'вокзала', 'чем', 'артикль', 'старый', 'офис'])
    ]
  },
  {
    id: 'passive-voice',
    group: 'Другие правила',
    title: 'Пассивный залог',
    level: 'B1',
    rule: 'Используй пассив, когда в центре внимания объект действия. Поставь be в нужное время и добавь третью форму глагола. При необходимости укажи исполнителя через by.',
    examples: [
      ['The bridge was built in 1960.', 'Мост построили в 1960 году.'],
      ['The rooms are cleaned every morning.', 'Комнаты убирают каждое утро.']
    ],
    exercises: [
      grammarExercise('passive-voice-make', 'This table ___ by a local carpenter in 2010.', 'make', ['was made'], 'Стол — объект действия. In 2010 требует was, а третья форма make — made.', 'был сделан', 'Этот стол сделал местный плотник в 2010 году.', ['этот', 'стол', 'кем', 'артикль', 'местным', 'плотником', 'в']),
      grammarExercise('passive-voice-check', 'The emergency exits ___ by the safety team every Monday.', 'check', ['are checked'], 'Действие регулярно выполняют над exits. Множественное число требует are checked.', 'проверяются', 'Аварийные выходы проверяются службой безопасности каждый понедельник.', ['артикль', 'аварийные', 'выходы', 'кем', 'артикль', 'безопасности', 'командой', 'каждый', 'понедельник']),
      grammarExercise('passive-voice-translate', 'The book ___ from Spanish into three languages so far.', 'translate', ['has been translated'], 'So far связывает результат с настоящим. Для пассива нужна форма has been translated.', 'переведена', 'К настоящему моменту книгу перевели с испанского на три языка.', ['артикль', 'книга', 'с', 'испанского', 'на', 'три', 'языка', 'до', 'сих пор']),
      grammarExercise('passive-voice-build', 'The stone bridge ___ more than two hundred years ago.', 'build', ['was built'], 'Прошлое время с указанием срока (ago) требует was + третьей формы built.', 'был построен', 'Каменный мост построили более двухсот лет назад.', ['артикль', 'каменный', 'мост', 'более', 'чем', 'двести', 'сотен', 'лет', 'назад']),
      grammarExercise('passive-voice-send', 'The final invitations ___ tomorrow morning.', 'send', ['will be sent'], 'Пассив в будущем времени строится по схеме will be + третья форма (sent).', 'будут отправлены', 'Окончательные приглашения отправят завтра утром.', ['артикль', 'окончательные', 'приглашения', 'завтра', 'утром']),
      grammarExercise('passive-voice-clean', 'Fresh towels ___ in every room before guests arrive.', 'place', ['are placed'], 'Регулярное действие в настоящем со множественным числом требует are placed.', 'раскладываются', 'Свежие полотенца раскладывают в каждом номере до приезда гостей.', ['свежие', 'полотенца', 'в', 'каждом', 'номере', 'до того как', 'гости', 'приезжают']),
      grammarExercise('passive-voice-serve', 'Breakfast ___ in the courtyard from seven until ten.', 'serve', ['is served'], 'Ежедневный факт о завтраке в единственном числе требует пассива is served.', 'подаётся', 'Завтрак подаётся во внутреннем дворике с семи до десяти.', ['завтрак', 'в', 'артикль', 'дворике', 'с', 'семи', 'до', 'десяти'])
    ]
  },
  {
    id: 'reported-speech',
    group: 'Другие правила',
    title: 'Косвенная речь',
    level: 'B1',
    rule: 'Когда передаёшь чьи-то слова о завершённой ситуации через said или told, время обычно сдвигается назад. Present Simple становится Past Simple, will — would. В косвенном вопросе используй порядок слов обычного утверждения.',
    examples: [
      ['“I am cold,” he said. → He said he was cold.', '«Мне холодно», — сказал он. → Он сказал, что ему холодно.'],
      ['“Where do you live?” → She asked where I lived.', '«Где ты живёшь?» → Она спросила, где я живу.']
    ],
    exercises: [
      grammarExercise('reported-speech-feel', '“I feel tired,” Dan said yesterday. Dan said that he ___ tired that day.', 'feel', ['felt'], 'That day отсылает ко вчерашней ситуации. Present Simple в прямой речи стал Past Simple.', 'чувствовал себя', '«Я чувствую усталость», — сказал Дэн вчера. Дэн сказал, что в тот день чувствовал усталость.', ['я', 'чувствую', 'усталость', 'Дэн', 'сказал', 'вчера', 'Дэн', 'сказал', 'что', 'он', 'усталым', 'в тот', 'день']),
      grammarExercise('reported-speech-call', '“I will call later,” she said. She said she ___ later.', 'will / call', ['would call', "'d call"], 'Will в сообщении о прошлых словах можно передать через would.', 'позвонит', '«Я позвоню позже», — сказала она. Она сказала, что позвонит позже.', ['я', 'будущее время', 'позвоню', 'позже', 'она', 'сказала', 'она', 'сказала', 'она', 'позже']),
      grammarExercise('reported-speech-wait', '“Why are you waiting?” he asked me yesterday. He asked why I ___.', 'wait', ['was waiting'], 'После why ставим порядок слов утверждения. Are waiting из прямой речи стало was waiting.', 'ждал', '«Почему ты ждёшь?» — спросил он меня вчера. Он спросил, почему я ждал.', ['почему', 'глагол-связка', 'ты', 'ждёшь', 'он', 'спросил', 'меня', 'вчера', 'он', 'спросил', 'почему', 'я']),
      grammarExercise('reported-speech-live', '“We live near the park,” they told us last year. They told us they ___ near the park.', 'live', ['lived'], 'После told в прошлом Present Simple (live) сдвигается в Past Simple (lived).', 'жили', '«Мы живём рядом с парком», — сказали они нам в прошлом году. Они сказали нам, что жили рядом с парком.', ['мы', 'живём', 'рядом', 'артикль', 'парком', 'они', 'сказали', 'нам', 'в прошлом', 'году', 'они', 'сказали', 'нам', 'они', 'рядом', 'артикль', 'парком']),
      grammarExercise('reported-speech-can', '“I can fix the lock,” Sam said. Sam said he ___ the lock.', 'can / fix', ['could fix'], 'В косвенной речи после said модальный глагол can переходит в could.', 'сможет починить', '«Я могу починить замок», — сказал Сэм. Сэм сказал, что сможет починить замок.', ['я', 'могу', 'починить', 'артикль', 'замок', 'Сэм', 'сказал', 'Сэм', 'сказал', 'он', 'артикль', 'замок']),
      grammarExercise('reported-speech-finish', '“I have finished the slides,” Anna told her manager. Anna told her manager she ___ the slides.', 'finish', ['had finished', "'d finished"], 'Present Perfect в прямой речи после told сдвигается в Past Perfect (had finished).', 'закончила', '«Я закончила слайды», — сказала Анна руководителю. Анна сказала руководителю, что закончила слайды.', ['я', 'вспомогательный глагол', 'закончила', 'артикль', 'слайды', 'Анна', 'сказала', 'её', 'руководителю', 'Анна', 'сказала', 'её', 'руководителю', 'она', 'артикль', 'слайды']),
      grammarExercise('reported-speech-where', '“Where does Leo work?” she asked me yesterday. She asked me where Leo ___.', 'work', ['worked'], 'В косвенном вопросе убираем вспомогательный does и ставим глагол в Past Simple.', 'работал', '«Где работает Лео?» — спросила она меня вчера. Она спросила меня, где работает Лео.', ['где', 'вспомогательный глагол', 'Лео', 'работает', 'она', 'спросила', 'меня', 'вчера', 'она', 'спросила', 'меня', 'где', 'Лео'])
    ]
  },
  {
    id: 'modal-verbs',
    group: 'Другие правила',
    title: 'Модальные глаголы',
    level: 'A2',
    rule: 'После can, could, should и must ставь начальную форму смыслового глагола без to. Can выражает способность или разрешение, should даёт совет, а must говорит о необходимости.',
    examples: [
      ['He can swim very well.', 'Он очень хорошо плавает.'],
      ['You should call a doctor.', 'Тебе стоит позвонить врачу.']
    ],
    exercises: [
      grammarExercise('modal-verbs-read', 'My little sister can ___ in English now.', 'read', ['read'], 'После can нужна начальная форма без to.', 'читать', 'Моя младшая сестра уже умеет читать по-английски.', ['моя', 'младшая', 'сестра', 'умеет', 'на', 'английском', 'сейчас']),
      grammarExercise('modal-verbs-rest', "You've been working all day. You ___ for a bit.", 'should / rest', ['should rest'], 'Для совета ставим should + rest.', 'стоит отдохнуть', 'Ты работаешь весь день. Тебе стоит немного отдохнуть.', ['ты уже', 'вспомогательный глагол', 'работаешь', 'весь', 'день', 'ты', 'на', 'артикль', 'немного']),
      grammarExercise('modal-verbs-show', 'At this gate, every passenger must ___ a ticket.', 'show', ['show'], 'После must глагол остаётся в начальной форме даже с every passenger.', 'показать', 'У этого выхода каждый пассажир обязан показать билет.', ['у', 'этого', 'выхода', 'каждый', 'пассажир', 'обязан', 'артикль', 'билет']),
      grammarExercise('modal-verbs-wear', 'Cyclists ___ a helmet on this mountain road. It is the law.', 'must / wear', ['must wear'], 'Строгое правило по закону выражается через must + начальную форму wear.', 'обязаны надевать', 'На этой горной дороге велосипедисты обязаны надевать шлем. Таков закон.', ['велосипедисты', 'артикль', 'шлем', 'на', 'этой', 'горной', 'дороге', 'это', 'глагол-связка', 'артикль', 'закон']),
      grammarExercise('modal-verbs-swim', 'When I was six, I ___ across the whole pool.', 'could / swim', ['could swim'], 'Способность в прошлом передаётся с помощью could и начальной формы swim.', 'умел переплывать', 'Когда мне было шесть лет, я умел переплыть весь бассейн.', ['когда', 'мне', 'было', 'шесть', 'я', 'через', 'артикль', 'весь', 'бассейн']),
      grammarExercise('modal-verbs-park', 'Look at the sign! You ___ in front of the fire exit.', 'must / not / park', ['must not park', "mustn't park"], 'Запрет выражается через must not + начальную форму без to.', 'нельзя парковаться', 'Посмотри на знак! Перед пожарным выходом парковаться нельзя.', ['посмотри', 'на', 'артикль', 'знак', 'ты', 'перед', 'часть in front of', 'предлог', 'артикль', 'пожарным', 'выходом']),
      grammarExercise('modal-verbs-bring', 'It might get chilly by the lake, so you ___ a sweater.', 'should / bring', ['should bring'], 'Дружеский совет оформляется через should и начальную форму bring.', 'стоит взять', 'У озера может похолодать, так что тебе стоит взять свитер.', ['оно', 'может', 'стать', 'прохладно', 'у', 'артикль', 'озера', 'поэтому', 'ты', 'артикль', 'свитер'])
    ]
  },
  {
    id: 'gerund-infinitive',
    group: 'Другие правила',
    title: 'Герундий и инфинитив',
    level: 'B1',
    rule: 'Форма следующего глагола зависит от первого. После enjoy, avoid и finish используй форму на -ing. После decide, hope и want обычно ставь to + начальную форму.',
    examples: [
      ['I enjoy cooking for friends.', 'Мне нравится готовить для друзей.'],
      ['They decided to wait outside.', 'Они решили подождать снаружи.']
    ],
    exercises: [
      grammarExercise('gerund-infinitive-walk', 'We enjoy ___ by the river in the evening.', 'walk', ['walking'], 'После enjoy употребляется форма на -ing.', 'гулять', 'Нам нравится гулять у реки по вечерам.', ['мы', 'любим', 'у', 'артикль', 'реки', 'в', 'артикль', 'вечером']),
      grammarExercise('gerund-infinitive-leave', 'After the meeting, they decided ___ early.', 'leave', ['to leave'], 'После decide ставим инфинитив с to.', 'уйти', 'После встречи они решили уйти пораньше.', ['после', 'артикль', 'встречи', 'они', 'решили', 'рано']),
      grammarExercise('gerund-infinitive-check', 'I finished ___ the last page just before lunch.', 'check', ['checking'], 'После finish ставим глагол на -ing.', 'проверять', 'Я закончил проверять последнюю страницу прямо перед обедом.', ['я', 'закончил', 'артикль', 'последнюю', 'страницу', 'прямо', 'перед', 'обедом']),
      grammarExercise('gerund-infinitive-avoid', 'Drivers avoid ___ through the city centre during rush hour.', 'drive', ['driving'], 'После avoid всегда используется герундий (глагол с -ing).', 'ездить', 'Водители стараются не ездить через центр города в час пик.', ['водители', 'избегают', 'через', 'артикль', 'города', 'центр', 'во время', 'пик', 'часа']),
      grammarExercise('gerund-infinitive-hope', 'We hope ___ our relatives in autumn.', 'visit', ['to visit'], 'После hope обычно употребляется инфинитив с частицей to.', 'навестить', 'Мы надеемся навестить родственников осенью.', ['мы', 'надеемся', 'наших', 'родственников', 'в', 'осенью']),
      grammarExercise('gerund-infinitive-mind', 'Would you mind ___ the window for a minute?', 'open', ['opening'], 'После вежливой конструкции would you mind всегда ставится форма на -ing.', 'открыть', 'Ты не против открыть окно на минутку?', ['бы', 'ты', 'возражал', 'артикль', 'окно', 'на', 'артикль', 'минуту']),
      grammarExercise('gerund-infinitive-promise', 'She promised ___ as soon as the train arrived.', 'call', ['to call'], 'После promise используется инфинитив с to.', 'позвонить', 'Она пообещала позвонить, как только прибудет поезд.', ['она', 'пообещала', 'как', 'только', 'как', 'артикль', 'поезд', 'прибыл'])
    ]
  },
  {
    id: 'quantifiers',
    group: 'Другие правила',
    title: 'Количество с much, many, few и little',
    level: 'A2',
    rule: 'Many и few используются с исчисляемыми существительными во множественном числе. Much и little используются с неисчисляемыми. A few и a little означают «немного», а few и little часто подчёркивают нехватку.',
    examples: [
      ['How much milk is left?', 'Сколько молока осталось?'],
      ['A few people stayed after class.', 'Несколько человек остались после занятия.']
    ],
    exercises: [
      grammarExercise('quantifiers-how-much', 'How ___ water do you drink in a day?', 'much / many', ['much'], 'Water в этом предложении неисчисляемое, поэтому подходит much.', 'много', 'Сколько воды ты выпиваешь за день?', ['как', 'воды', 'вспомогательный глагол', 'ты', 'пьёшь', 'за', 'артикль', 'день']),
      grammarExercise('quantifiers-how-many', 'How ___ books would you like to borrow?', 'much / many', ['many'], 'Books — исчисляемое существительное во множественном числе.', 'много', 'Сколько книг ты хотел бы взять?', ['как', 'книг', 'бы', 'ты', 'хотел', 'частица инфинитива', 'одолжить']),
      grammarExercise('quantifiers-a-little', 'I have enough time to help. I just need ___ patience.', 'a little / a few', ['a little'], 'Patience неисчисляемое. A little передаёт значение «немного терпения».', 'немного', 'У меня достаточно времени помочь. Мне просто нужно немного терпения.', ['я', 'имею', 'достаточно', 'времени', 'чтобы', 'помочь', 'я', 'просто', 'нуждаюсь', 'терпения']),
      grammarExercise('quantifiers-a-few', 'We only have ___ seats left for tonight.', 'a few / a little', ['a few'], 'Seats — исчисляемое существительное во множественном числе, поэтому выбираем a few.', 'несколько', 'На сегодня вечером осталось всего несколько мест.', ['мы', 'только', 'имеем', 'мест', 'оставшихся', 'на', 'сегодня вечером']),
      grammarExercise('quantifiers-little', 'There is very ___ sugar left, so we cannot bake the cake.', 'little / few', ['little'], 'Sugar неисчисляемое. Very little подчёркивает нехватку сахара.', 'мало', 'Сахара осталось совсем мало, так что мы не сможем испечь торт.', ['там', 'есть', 'очень', 'сахара', 'оставшегося', 'поэтому', 'мы', 'не можем', 'испечь', 'артикль', 'торт']),
      grammarExercise('quantifiers-many', 'Too ___ people tried to enter the hall at once.', 'much / many', ['many'], 'People — исчисляемое во множественном числе, поэтому ставим many.', 'много', 'Слишком много людей попыталось войти в зал одновременно.', ['слишком', 'людей', 'попытались', 'частица инфинитива', 'войти', 'артикль', 'зал', 'за', 'раз']),
      grammarExercise('quantifiers-much', 'There was not ___ traffic on the bridge this morning.', 'much / many', ['much'], 'Traffic — неисчисляемое существительное, поэтому в отрицании используем much.', 'много', 'Сегодня утром на мосту было не так много машин.', ['там', 'было', 'не', 'движения', 'на', 'артикль', 'мосту', 'этим', 'утром'])
    ]
  },
  {
    id: 'relative-clauses',
    group: 'Другие правила',
    title: 'Определительные придаточные',
    level: 'B1',
    rule: 'Who относится к человеку, which — к предмету или животному, whose показывает принадлежность. В придаточном, которое помогает определить, о ком или о чём речь, who и which часто можно заменить на that. В придаточном между запятыми that не используется.',
    examples: [
      ['The woman who lives next door is a vet.', 'Женщина, которая живёт по соседству, работает ветеринаром.'],
      ['The jacket, which I bought online, fits perfectly.', 'Куртка, которую я купил онлайн, сидит идеально.']
    ],
    exercises: [
      grammarExercise('relative-clauses-who', 'The person ___ answered the phone was very helpful.', 'who / which / that', ['who', 'that'], 'Person обозначает человека. Здесь придаточное без запятых, поэтому возможны who и that.', 'который', 'Человек, который ответил на звонок, очень помог.', ['артикль', 'человек', 'ответил', 'артикль', 'телефон', 'был', 'очень', 'отзывчивым']),
      grammarExercise('relative-clauses-which', "My phone, ___ I bought last month, has already broken.", 'who / which / that', ['which'], 'Телефон — предмет. Придаточное стоит между запятыми, поэтому нужна форма which.', 'который', 'Мой телефон, который я купил в прошлом месяце, уже сломался.', ['мой', 'телефон', 'я', 'купил', 'в прошлом', 'месяце', 'вспомогательный глагол', 'уже', 'сломался']),
      grammarExercise('relative-clauses-whose', 'I spoke to the neighbour ___ cat was sitting in our garden.', 'whose / who / which', ['whose'], 'Whose показывает, что кот принадлежит соседу.', 'чей', 'Я поговорил с соседом, чей кот сидел у нас в саду.', ['я', 'поговорил', 'с', 'артикль', 'соседом', 'кот', 'был', 'сидящим', 'в', 'нашем', 'саду']),
      grammarExercise('relative-clauses-teacher', 'The teacher ___ runs the evening class speaks four languages.', 'who / which / that', ['who', 'that'], 'Teacher — человек, придаточное без запятых, поэтому подходят who и that.', 'который', 'Преподаватель, который ведёт вечернюю группу, говорит на четырёх языках.', ['артикль', 'преподаватель', 'ведёт', 'артикль', 'вечерний', 'курс', 'говорит', 'четыре', 'языка']),
      grammarExercise('relative-clauses-book', 'The book ___ you recommended was hard to put down.', 'which / who / that', ['which', 'that'], 'Book — предмет в определяющем придаточном без запятых, поэтому подходят which и that.', 'которую', 'От книги, которую ты порекомендовал, было трудно оторваться.', ['артикль', 'книга', 'ты', 'порекомендовал', 'была', 'трудной', 'чтобы', 'отложить', 'часть put down']),
      grammarExercise('relative-clauses-bike', 'We helped a cyclist ___ chain had snapped on the hill.', 'whose / who / which', ['whose'], 'Whose указывает на принадлежность: цепь велосипедиста.', 'у которого', 'Мы помогли велосипедисту, у которого на подъёме порвалась цепь.', ['мы', 'помогли', 'артикль', 'велосипедисту', 'цепь', 'вспомогательный глагол', 'порвалась', 'на', 'артикль', 'холме']),
      grammarExercise('relative-clauses-paris', 'Lyon, ___ sits between two rivers, is famous for its food.', 'which / who / that', ['which'], 'Город — не человек, а придаточное выделено запятыми, поэтому that нельзя использовать.', 'который', 'Лион, расположенный между двумя реками, славится своей кухней.', ['Лион', 'расположен', 'между', 'двумя', 'реками', 'глагол-связка', 'знаменит', 'за', 'его', 'кухню'])
    ]
  }
];

// Learning aids are keyed by topic so the practice exercises keep stable IDs.
const grammarVisuals = {
  'present-simple': {
    formula: ['подлежащее', 'глагол / глагол + s'],
    example: ['works', "doesn't drink"],
    timeline: { description:'Привычка повторяется в разные моменты, включая настоящее.', bars: [], dots:[17,36,55,74,93], reference:55 }
  },
  'present-continuous': {
    formula: ['подлежащее', 'am / is / are', 'глагол + ing'],
    example: ["'m making", "'re staying"],
    timeline: { description:'Действие началось и продолжается в момент речи.', bars:[[32,70]], dots:[], reference:55 }
  },
  'present-perfect': {
    formula: ['подлежащее', 'have / has', 'третья форма'],
    example: ["'ve lost", 'Have you ever tried'],
    timeline: { description:'Действие произошло раньше, а его результат важен сейчас.', bars:[[34,55]], dots:[34], reference:55 }
  },
  'present-perfect-continuous': {
    formula: ['подлежащее', 'have / has been', 'глагол + ing'],
    example: ["'ve been looking", 'Have you been gardening'],
    timeline: { description:'Процесс начался раньше и продолжается до настоящего момента или только что закончился.', bars:[[19,55]], dots:[], reference:55 }
  },
  'past-simple': {
    formula: ['подлежащее', 'вторая форма / глагол + ed'],
    example: ['visited', 'Did you find'],
    timeline: { description:'Завершённое действие произошло в прошлом.', bars:[], dots:[29], reference:55 }
  },
  'past-continuous': {
    formula: ['подлежащее', 'was / were', 'глагол + ing'],
    example: ['was reading', 'were still having'],
    timeline: { description:'Действие было в процессе в определённый момент прошлого.', bars:[[14,43]], dots:[29], reference:55 }
  },
  'past-perfect': {
    formula: ['подлежащее', 'had', 'третья форма'],
    example: ['had already left', 'had gone'],
    timeline: { description:'Одно событие завершилось до другого события в прошлом.', bars:[], dots:[15,36], reference:55 }
  },
  'past-perfect-continuous': {
    formula: ['подлежащее', 'had been', 'глагол + ing'],
    example: ['had been raining', "'d been waiting"],
    timeline: { description:'Действие длилось до другого момента в прошлом.', bars:[[8,37]], dots:[37], reference:55 }
  },
  'future-simple': {
    formula: ['подлежащее', 'will', 'начальная форма'],
    example: ["'ll open", 'will be'],
    timeline: { description:'Обещание, решение или прогноз относится к будущему.', bars:[], dots:[78], reference:55 }
  },
  'future-continuous': {
    formula: ['подлежащее', 'will be', 'глагол + ing'],
    example: ["'ll be flying", "'ll be driving"],
    timeline: { description:'Действие будет в процессе в выбранный момент будущего.', bars:[[67,94]], dots:[80], reference:55 }
  },
  'future-perfect': {
    formula: ['подлежащее', 'will have', 'третья форма'],
    example: ["'ll have sent", 'will have closed'],
    timeline: { description:'Результат будет достигнут к указанному моменту в будущем.', bars:[[68,84]], dots:[68,84], reference:55 }
  },
  'future-perfect-continuous': {
    formula: ['подлежащее', 'will have been', 'глагол + ing'],
    example: ["'ll have been working", 'will have been hiking'],
    timeline: { description:'К выбранному моменту в будущем действие будет длиться определённое время.', bars:[[61,88]], dots:[88], reference:55 }
  },
  'zero-conditional': {
    formula: ['if + Present Simple', 'Present Simple'],
    example: ['If water freezes', 'If I work late'],
    relationship: ['Условие', 'Закономерный результат'],
    description:'Общий факт или повторяющаяся ситуация.'
  },
  'first-conditional': {
    formula: ['if + Present Simple', 'will + начальная форма'],
    example: ['If it rains tomorrow', "You'll miss"],
    relationship: ['Реальное условие', 'Возможный результат'],
    description:'Вероятная ситуация в будущем.'
  },
  'second-conditional': {
    formula: ['if + Past Simple', 'would + начальная форма'],
    example: ['If I had more time', "I'd take"],
    relationship: ['Воображаемое условие', 'Воображаемый результат'],
    description:'Представляем маловероятную или нереальную ситуацию сейчас или в будущем.'
  },
  'third-conditional': {
    formula: ['if + had + третья форма', 'would have + третья форма'],
    example: ['If we had left earlier', "would've stayed"],
    relationship: ['Несбывшееся условие в прошлом', 'Воображаемый результат в прошлом'],
    description:'Представляем, как прошлое могло сложиться иначе.'
  },
  'mixed-conditional': {
    formula: ['if + had + третья форма', 'would + начальная форма'],
    example: ["If I'd gone to bed earlier", "wouldn't have missed"],
    relationship: ['Прошлое условие', 'Воображаемый результат сейчас'],
    description:'Один из вариантов: прошлое условие влияет на результат в настоящем.'
  },
  'articles': {
    formula: ['a / an', 'неопределённый предмет', 'the', 'конкретный предмет'],
    example: ['a book', 'an hour']
  },
  'comparison': {
    formula: ['прилагательное + er / more', 'than', 'the + прилагательное + est / most'],
    example: ['lighter', 'the most interesting']
  },
  'passive-voice': {
    formula: ['объект действия', 'be в нужном времени', 'третья форма'],
    example: ['was built', 'are cleaned']
  },
  'reported-speech': {
    formula: ['said / told', 'кто', 'сообщение'],
    example: ['he was cold', 'she asked where I lived']
  },
  'modal-verbs': {
    formula: ['подлежащее', 'can / should / must', 'начальная форма'],
    example: ['can swim', 'should call']
  },
  'gerund-infinitive': {
    formula: ['enjoy / avoid / finish', 'глагол + ing', 'decide / hope / want', 'to + начальная форма'],
    example: ['enjoy cooking', 'decided to wait']
  },
  'quantifiers': {
    formula: ['many / few', 'исчисляемые', 'much / little', 'неисчисляемые'],
    example: ['much milk', 'A few people']
  },
  'relative-clauses': {
    formula: ['who', 'человек', 'which', 'предмет', 'whose', 'принадлежность'],
    example: ['who lives next door', 'which I bought online']
  }
};
