import type { PracticeLesson } from "./code-exercises.ts";
import type { CourseLevel } from "./course-levels.ts";
import type { CourseId } from "./lessons.ts";

type TrackContent = { title: string; steps: readonly PracticeLesson[] };

export const higherLevels: Record<CourseId, Record<Exclude<CourseLevel, "beginner">, TrackContent>> = {
  javascript: {
    intermediate: {
      title: "Обработка массивов",
      steps: [
        {
          id: "javascript-filter", title: "Отбор элементов через filter",
          theory: "filter вызывает функцию для каждого элемента. В новый массив попадают элементы, для которых функция вернула истинное значение.",
          exampleCode: "const prices = [10, 25, 30];\nconsole.log(prices.filter(price => price >= 25));",
          code: "const scores = [2, 5, 8];\nconsole.log(scores.filter(score => score > 5));",
          question: "Какой массив выведет программа?", options: ["[5, 8]", "[8]", "[2, 5]", "[false, false, true]"], correct: 1,
          hint: "Пять равно границе, а оператор > требует строго большего значения.",
          explanation: "Только 8 проходит условие score > 5.",
          exercise: {
            title: "Оставь 10 и выше", starter: "const scores = [4, 10, 12];",
            instruction: "Объяви const passed. Используй scores.filter со стрелочной функцией с параметром score. Оставь значения не меньше 10.",
            hint: "Условие внутри filter — score >= 10.",
            explanation: "В passed попадут 10 и 12, исходный scores сохранится.",
            pattern: /^\s*const\s+passed\s*=\s*scores\s*\.\s*filter\s*\(\s*(?:score|\(\s*score\s*\))\s*=>\s*score\s*>=\s*10\s*\)\s*;?\s*$/u,
          },
        },
        {
          id: "javascript-map", title: "Преобразование через map",
          theory: "map возвращает новый массив той же длины. Каждый его элемент — результат функции преобразования соответствующего исходного элемента.",
          exampleCode: "const names = ['Ada', 'Lin'];\nconsole.log(names.map(name => name.length));",
          code: "const values = [2, 5];\nconsole.log(values.map(value => value * 3));",
          question: "Какой массив получится?", options: ["[2, 5]", "[6, 8]", "[6, 15]", "[3, 3]"], correct: 2,
          hint: "Умножь каждое значение на 3.",
          explanation: "map помещает в новый массив результаты 2 × 3 и 5 × 3.",
          exercise: {
            title: "Удвой баллы", starter: "const scores = [3, 6, 8];",
            instruction: "Объяви const doubled. Используй scores.map со стрелочной функцией с параметром score и удвой каждый элемент.",
            hint: "Функция преобразования может возвращать score * 2.",
            explanation: "map собирает в doubled значения 6, 12 и 16.",
            pattern: /^\s*const\s+doubled\s*=\s*scores\s*\.\s*map\s*\(\s*(?:score|\(\s*score\s*\))\s*=>\s*(?:score\s*\*\s*2|2\s*\*\s*score)\s*\)\s*;?\s*$/u,
          },
        },
      ],
    },
    advanced: {
      title: "Композиция и состояние",
      steps: [
        {
          id: "javascript-reduce", title: "Свёртка массива через reduce",
          theory: "reduce передаёт результат предыдущего шага следующему вызову функции. Начальное значение задаёт аккумулятор ещё до первого элемента.",
          exampleCode: "const fees = [2, 3];\nconsole.log(fees.reduce((total, fee) => total + fee, 0));",
          code: "const values = [2, 3, 4];\nconsole.log(values.reduce((total, value) => total * value, 1));",
          question: "Что выведет программа?", options: ["0", "9", "24", "1"], correct: 2,
          hint: "Начни с единицы и на каждом шаге умножай аккумулятор на очередное число.",
          explanation: "Аккумулятор последовательно становится 2, 6 и 24.",
          exercise: {
            title: "Посчитай сумму", starter: "const scores = [4, 6, 8];",
            instruction: "Объяви const sum. В scores.reduce используй параметры total и score, сложи их и задай начальное значение 0.",
            hint: "Передай стрелочную функцию и отдельным аргументом число 0.",
            explanation: "reduce начинает с нуля и прибавляет каждый балл, получая 18.",
            pattern: /^\s*const\s+sum\s*=\s*scores\s*\.\s*reduce\s*\(\s*\(\s*total\s*,\s*score\s*\)\s*=>\s*(?:total\s*\+\s*score|score\s*\+\s*total)\s*,\s*0\s*\)\s*;?\s*$/u,
          },
        },
        {
          id: "javascript-closures", title: "Замыкания",
          theory: "Вложенная функция сохраняет доступ к переменным внешней функции после её завершения. У каждого вызова внешней функции своё окружение.",
          exampleCode: "function makeLabel(prefix) {\n  return value => prefix + value;\n}\nconst label = makeLabel('ID: ');\nconsole.log(label(3));",
          code: "function counter() {\n  let value = 0;\n  return () => ++value;\n}\nconst a = counter();\nconst b = counter();\na();\nconsole.log(b());",
          question: "Что выведет вызов b()?", options: ["0", "2", "1", "undefined"], correct: 2,
          hint: "У a и b свои переменные value.",
          explanation: "Вызов a изменил только его переменную. Первый вызов b возвращает 1.",
          exercise: {
            title: "Верни функцию с запомненным множителем",
            instruction: "Напиши function multiplier(factor), которая возвращает стрелочную функцию с параметром value. Она умножает value на factor.",
            hint: "После return верни value => value * factor.",
            explanation: "Возвращённая функция сохраняет factor из вызова multiplier.",
            pattern: /^\s*function\s+multiplier\s*\(\s*factor\s*\)\s*\{\s*return[ \t]+(?:value|\(\s*value\s*\))\s*=>\s*(?:value\s*\*\s*factor|factor\s*\*\s*value)\s*;?\s*\}\s*$/u,
          },
        },
      ],
    },
  },
  python: {
    intermediate: {
      title: "Работа со словарями", steps: [{
        id: "python-dicts", title: "Безопасное чтение ключа",
        theory: "Метод get читает значение из словаря. Если ключа нет, он возвращает переданное значение по умолчанию.",
        exampleCode: 'visits = {"home": 3}\nprint(visits.get("profile", 0))',
        code: 'scores = {"ada": 5}\nprint(scores.get("ada", 0))',
        question: "Что выведет программа?", options: ["0", "5", "None", "Ошибка"], correct: 1,
        hint: "Значение по умолчанию нужно только для отсутствующего ключа.",
        explanation: "Ключ ada есть в словаре, поэтому get возвращает 5.",
        exercise: {
          title: "Прочитай результат гостя", starter: 'scores = {"ada": 5}',
          instruction: 'Присвой переменной result значение ключа "guest" из scores через get. Значение по умолчанию — 0.',
          hint: 'Используй scores.get("guest", 0).',
          explanation: "Ключ guest отсутствует, поэтому result получает 0.",
          pattern: /^(?:[ \t]*\r?\n)*result[ \t]*=[ \t]*scores\.get\([ \t]*(["'])guest\1[ \t]*,[ \t]*0[ \t]*\)\s*$/u,
        },
      }],
    },
    advanced: {
      title: "Генераторы и ленивые вычисления", steps: [{
        id: "python-generators", title: "Суммирование через генератор",
        theory: "Генератор вычисляет элементы по одному при запросе. sum принимает итерируемое значение и может суммировать элементы без промежуточного списка.",
        exampleCode: "print(sum(value * 2 for value in [1, 2, 3]))",
        code: "print(sum(value for value in [1, 4, 6] if value > 3))",
        question: "Какой результат получит sum?", options: ["11", "6", "10", "0"], correct: 2,
        hint: "Через условие проходят 4 и 6.",
        explanation: "Генератор передаёт sum значения 4 и 6, сумма равна 10.",
        exercise: {
          title: "Суммируй подходящие баллы", starter: "scores = [2, 5, 8]",
          instruction: "Присвой total сумму значений из scores не меньше 5. Передай в sum генератор с переменной score.",
          hint: "Внутри sum запиши score for score in scores if score >= 5.",
          explanation: "Генератор пропускает 2 и передаёт в сумму 5 и 8.",
          pattern: /^(?:[ \t]*\r?\n)*total[ \t]*=[ \t]*sum\([ \t]*score[ \t]+for[ \t]+score[ \t]+in[ \t]+scores[ \t]+if[ \t]+score[ \t]*>=[ \t]*5[ \t]*\)\s*$/u,
        },
      }],
    },
  },
  typescript: {
    intermediate: {
      title: "Описание объектов", steps: [{
        id: "typescript-object-types", title: "Необязательные свойства",
        theory: "Знак ? после имени свойства позволяет опустить это свойство. При чтении с включённым strictNullChecks нужно учитывать undefined.",
        exampleCode: 'type User = { name: string; nickname?: string };\nconst user: User = { name: "Ada" };',
        code: 'type User = { name: string; nickname?: string };\nconst user: User = { name: "Lin" };\nconsole.log(user.nickname);',
        question: "Что выведет консоль?", options: ["Lin", "Пустую строку", "undefined", "Будет ошибка типов"], correct: 2,
        hint: "Объект не содержит nickname, и тип разрешает его отсутствие.",
        explanation: "Чтение отсутствующего свойства даёт undefined.",
        exercise: {
          title: "Опиши учебный профиль",
          instruction: "Объяви тип Profile с обязательным свойством name: string и необязательным score типа number.",
          hint: "После score поставь знак ? перед двоеточием.",
          explanation: "name нужен для любого профиля, а score можно опустить.",
          pattern: /^\s*type\s+Profile\s*=\s*\{\s*name\s*:\s*string\s*[;,]\s*score\s*\?\s*:\s*number\s*[;,]?\s*\}\s*;?\s*$/u,
        },
      }],
    },
    advanced: {
      title: "Обобщённые функции", steps: [{
        id: "typescript-generics", title: "Сохранение типа через generic",
        theory: "Параметр типа T связывает тип аргумента с типом результата. Это позволяет переиспользовать функцию и сохранить точную информацию о значении.",
        exampleCode: "function identity<T>(value: T): T { return value; }\nconst label = identity<string>('Buildly');",
        code: "function identity<T>(value: T): T { return value; }\nconst count = identity<number>(4);",
        question: "Какой тип получит count?", options: ["any", "string", "unknown", "number"], correct: 3,
        hint: "При вызове T явно задан как number.",
        explanation: "Функция возвращает T, поэтому тип результата этого вызова — number.",
        exercise: {
          title: "Сохрани тип аргумента",
          instruction: "Объяви функцию identity<T> с параметром value типа T и возвращаемым типом T. Верни value.",
          hint: "Укажи <T> после имени функции и используй T дважды в сигнатуре.",
          explanation: "Один и тот же T связывает вход и результат.",
          pattern: /^\s*function\s+identity\s*<\s*T\s*>\s*\(\s*value\s*:\s*T\s*\)\s*:\s*T\s*\{\s*return[ \t]+value\s*;?\s*\}\s*$/u,
        },
      }],
    },
  },
  java: {
    intermediate: {
      title: "Коллекции", steps: [{
        id: "java-list-size", title: "Длина списка через size",
        theory: "Список List хранит последовательность объектов. Метод size() возвращает число её элементов, а get(index) читает элемент по индексу.",
        exampleCode: 'var names = java.util.List.of("Ada", "Lin");\nSystem.out.println(names.get(0));',
        code: "var points = java.util.List.of(5, 8, 13);\nSystem.out.println(points.size());",
        question: "Что выведет программа?", options: ["13", "3", "2", "5"], correct: 1,
        hint: "size() возвращает количество элементов.",
        explanation: "В points три элемента, поэтому size() возвращает 3.",
        exercise: {
          title: "Посчитай элементы списка", starter: "var points = java.util.List.of(5, 8, 13);",
          instruction: "Объяви int count и присвой ему количество элементов points через size().",
          hint: "У List используется вызов points.size().",
          explanation: "count получает длину списка — 3.",
          pattern: /^\s*int\s+count\s*=\s*points\s*\.\s*size\s*\(\s*\)\s*;\s*$/u,
        },
      }],
    },
    advanced: {
      title: "Потоки и агрегация", steps: [{
        id: "java-stream-filter", title: "Подсчёт подходящих элементов Stream",
        theory: "filter задаёт отбор элементов потока, а count запускает обработку и возвращает число оставшихся элементов как long.",
        exampleCode: "var scores = java.util.List.of(2, 6, 10);\nSystem.out.println(scores.stream().filter(score -> score >= 6).count());",
        code: "var scores = java.util.List.of(3, 5, 8);\nSystem.out.println(scores.stream().filter(score -> score > 5).count());",
        question: "Сколько элементов пройдёт фильтр?", options: ["2", "0", "3", "1"], correct: 3,
        hint: "Значение 5 равно границе, а проверка требует строго большего числа.",
        explanation: "Только 8 подходит под условие.",
        exercise: {
          title: "Посчитай зачтённые результаты", starter: "var scores = java.util.List.of(3, 5, 8);",
          instruction: "Объяви long passed и присвой число элементов scores не меньше 5. Используй stream(), filter с параметром score и count().",
          hint: "В filter запиши score -> score >= 5, затем вызови count().",
          explanation: "Поток сохранит 5 и 8. count() вернёт 2.",
          pattern: /^\s*long\s+passed\s*=\s*scores\s*\.\s*stream\s*\(\s*\)\s*\.\s*filter\s*\(\s*(?:score|\(\s*score\s*\))\s*->\s*score\s*>=\s*5\s*\)\s*\.\s*count\s*\(\s*\)\s*;\s*$/u,
        },
      }],
    },
  },
  csharp: {
    intermediate: {
      title: "Пустые значения", steps: [{
        id: "csharp-null-fallback", title: "Запасное значение через ??",
        theory: "Оператор ?? возвращает левое значение, если оно не null. В остальных случаях вычисляется выражение справа.",
        exampleCode: 'string? alias = null;\nConsole.WriteLine(alias ?? "Гость");',
        code: 'string? alias = "";\nConsole.WriteLine(alias ?? "Гость");',
        question: "Что выведет программа?", options: ["Гость", "null", "Пустую строку", "Ошибка"], correct: 2,
        hint: "Пустая строка является значением и не равна null.",
        explanation: "Левая часть не null, поэтому оператор возвращает пустую строку.",
        exercise: {
          title: "Задай имя по умолчанию", starter: "string? alias = null;",
          instruction: 'Объяви string label. Возьми alias или значение "Гость", используя ??.',
          hint: 'Запиши alias ?? "Гость".',
          explanation: "При null оператор использует правую часть, поэтому label получает «Гость».",
          pattern: /^\s*string\s+label\s*=\s*alias\s*\?\?\s*"Гость"\s*;\s*$/u,
        },
      }],
    },
    advanced: {
      title: "LINQ и запросы к коллекциям", steps: [{
        id: "csharp-linq-count", title: "Подсчёт с условием через LINQ",
        theory: "Метод Count из System.Linq может принимать предикат. Он считает только элементы, для которых условие истинно.",
        exampleCode: "using System.Linq;\nint[] scores = { 3, 6, 9 };\nConsole.WriteLine(scores.Count(score => score > 6));",
        code: "using System.Linq;\nint[] scores = { 2, 5, 8 };\nConsole.WriteLine(scores.Count(score => score >= 5));",
        question: "Какой счётчик выведет программа?", options: ["3", "2", "1", "13"], correct: 1,
        hint: "Условие выполняется для 5 и 8.",
        explanation: "Count возвращает число подходящих элементов, то есть 2.",
        exercise: {
          title: "Посчитай зачтённые баллы", starter: "using System.Linq;\nint[] scores = { 2, 5, 8 };",
          instruction: "Объяви int passed. Через scores.Count с параметром score посчитай элементы не меньше 5.",
          hint: "В Count передай score => score >= 5.",
          explanation: "Из трёх значений предикат выбирает два.",
          pattern: /^\s*int\s+passed\s*=\s*scores\s*\.\s*Count\s*\(\s*(?:score|\(\s*score\s*\))\s*=>\s*score\s*>=\s*5\s*\)\s*;\s*$/u,
        },
      }],
    },
  },
  go: {
    intermediate: {
      title: "Словари map", steps: [{
        id: "go-map-lookup", title: "Проверка наличия ключа",
        theory: "Чтение map с двумя результатами возвращает значение и признак наличия ключа. Это позволяет отличить отсутствующий ключ от записанного нулевого значения.",
        exampleCode: 'scores := map[string]int{"ada": 0}\nscore, ok := scores["ada"]\nfmt.Println(score, ok)',
        code: 'scores := map[string]int{"ada": 0}\n_, ok := scores["guest"]\nfmt.Println(ok)',
        question: "Какое значение напечатает fmt.Println?", options: ["true", "0", "false", "nil"], correct: 2,
        hint: "В словаре нет ключа guest.",
        explanation: "Для отсутствующего ключа второй результат равен false.",
        exercise: {
          title: "Прочитай значение и признак наличия", starter: 'scores := map[string]int{"ada": 0}',
          instruction: 'Через := объяви score и ok, прочитав ключ "ada" из scores.',
          hint: 'Используй score, ok := scores["ada"].',
          explanation: "score получает 0, а ok равно true, поскольку ключ существует.",
          pattern: /^\s*score[ \t]*,[ \t]*ok[ \t]*:=[ \t]*scores[ \t]*\[[ \t]*"ada"[ \t]*\][ \t]*;?\s*$/u,
        },
      }],
    },
    advanced: {
      title: "Обработка ошибок", steps: [{
        id: "go-error-returns", title: "Ранний выход при ошибке",
        theory: "Функции Go часто возвращают значение и error. Если err отличается от nil, можно сразу вернуть ошибку вызывающему коду и прекратить обработку.",
        exampleCode: "func loadName() (string, error) {\n    name, err := readName()\n    if err != nil {\n        return \"\", err\n    }\n    return name, nil\n}",
        code: "func loadScore() (int, error) {\n    score, err := readScore()\n    if err != nil {\n        return 0, err\n    }\n    return score, nil\n}",
        question: "Что вернёт loadScore, если readScore вернул ошибку?", options: ["score и nil", "0 и nil", "score и err", "0 и err"], correct: 3,
        hint: "При ненулевом err выполняется ранний return.",
        explanation: "Функция возвращает 0 вместе с исходной ошибкой. До последнего return выполнение не доходит.",
        exercise: {
          title: "Передай ошибку дальше",
          starter: "score, err := readScore()",
          instruction: "Напиши фрагмент внутри функции с результатами (int, error). Если err не равен nil, верни 0 и err.",
          hint: "Используй if err != nil и return 0, err внутри блока.",
          explanation: "Проверка позволяет вызывающему коду получить исходную ошибку.",
          pattern: /^\s*if[ \t]+err[ \t]*!=[ \t]*nil[ \t]*\{\s*return[ \t]+0[ \t]*,[ \t]*err[ \t]*;?\s*\}\s*$/u,
        },
      }],
    },
  },
};
