import type {
  Ingredient,
  Recipe,
  RecipeTag,
  Review,
  SmartScaleDetails,
  SmartScaleSummary,
  Tag,
  UserPreference,
} from "../api/types";

const tagTranslations: Record<string, string> = {
  Breakfast: "Сніданок",
  Lunch: "Обід",
  Dinner: "Вечеря",
  Healthy: "Корисне",
  Quick: "Швидко",
  Vegetarian: "Вегетаріанське",
  Comfort: "Комфортна їжа",
  "High Protein": "Багато білка",
};

const ingredientNameTranslations: Record<string, string> = {
  Egg: "Яйце",
  Milk: "Молоко",
  Salt: "Сіль",
  Butter: "Масло",
  "Rolled Oats": "Вівсяні пластівці",
  "Greek Yogurt": "Грецький йогурт",
  Blueberries: "Чорниця",
  Honey: "Мед",
  Pasta: "Паста",
  "Cherry Tomatoes": "Томати чері",
  Garlic: "Часник",
  Basil: "Базилік",
  Parmesan: "Пармезан",
  "Salmon Fillet": "Філе лосося",
  Rice: "Рис",
  Cucumber: "Огірок",
  Avocado: "Авокадо",
  Lemon: "Лимон",
  Chickpeas: "Нут",
  Tomatoes: "Томати",
  "Vegetable Stock": "Овочевий бульйон",
  Spinach: "Шпинат",
  "Smoked Paprika": "Копчена паприка",
  "Arborio Rice": "Рис арборіо",
  Mushrooms: "Гриби",
  "Truffle Oil": "Трюфельна олія",
};

const ingredientDescriptionTranslations: Record<string, string> = {
  "Chicken egg": "Куряче яйце",
  "Whole milk": "Цільне молоко",
  "Table salt": "Кухонна сіль",
  "Butter 82%": "Вершкове масло 82%",
  "Whole grain rolled oats": "Цільнозернові вівсяні пластівці",
  "Unsweetened Greek yogurt": "Несолодкий грецький йогурт",
  "Fresh blueberries": "Свіжа чорниця",
  "Floral honey": "Квітковий мед",
  "Dry pasta": "Суха паста",
  "Sweet cherry tomatoes": "Солодкі томати чері",
  "Fresh garlic cloves": "Свіжі зубчики часнику",
  "Fresh basil leaves": "Свіже листя базиліку",
  "Finely grated parmesan": "Дрібно натертий пармезан",
  "Skin-on salmon fillet": "Філе лосося зі шкірою",
  "Cooked jasmine rice": "Приготований жасминовий рис",
  "Fresh cucumber": "Свіжий огірок",
  "Ripe avocado": "Стиглий авокадо",
  "Fresh lemon": "Свіжий лимон",
  "Cooked chickpeas": "Відварений нут",
  "Crushed tomatoes": "Подрібнені томати",
  "Vegetable stock": "Овочевий бульйон",
  "Baby spinach": "Молодий шпинат",
  "Smoked paprika": "Копчена паприка",
  "Short-grain risotto rice": "Короткозернистий рис для різото",
  "Mixed mushrooms": "Мікс грибів",
  "Black truffle oil": "Олія з чорним трюфелем",
};

const recipeTitleTranslations: Record<string, string> = {
  "Classic Omelette": "Класичний омлет",
  "Super Omelette": "Супер омлет",
  "Berry Overnight Oats": "Нічна вівсянка з ягодами",
  "Roasted Tomato Pasta": "Паста із запеченими томатами",
  "Lemon Herb Salmon Bowl": "Боул з лососем, лимоном і травами",
  "Spicy Chickpea Soup": "Гострий суп із нутом",
  "Mushroom Truffle Risotto": "Різото з грибами та трюфелем",
};

const recipeDescriptionTranslations: Record<string, string> = {
  "Simple classic omelette": "Простий класичний омлет",
  "Best omelette": "Поживний омлет на кожен день",
  "Chilled oats with yogurt, berries and chia for a quick breakfast.": "Охолоджена вівсянка з йогуртом, ягодами та чіа для швидкого сніданку.",
  "Comforting pasta with roasted cherry tomatoes, garlic and basil.": "Затишна паста із запеченими томатами чері, часником і базиліком.",
  "Baked salmon with rice, cucumber and a bright lemon dressing.": "Запечений лосось із рисом, огірком і яскравою лимонною заправкою.",
  "A rich tomato soup with chickpeas, paprika and spinach.": "Насичений томатний суп із нутом, паприкою та шпинатом.",
  "Creamy risotto with mushrooms, parmesan and a touch of truffle.": "Ніжне різото з грибами, пармезаном і трюфельною ноткою.",
};

const recipeInstructionTranslations: Record<string, string> = {
  "Beat eggs, add salt, fry with butter": "Збийте яйця, додайте сіль і обсмажте на вершковому маслі.",
  "Beat eggs, add salt, fry with more butter": "Збийте яйця, додайте сіль і обсмажте з більшою кількістю вершкового масла.",
  "Mix oats, yogurt and milk for 2 minutes until smooth. Stir in chia for 1 minute. Refrigerate for 480 minutes. Top with berries and honey before serving.": "Змішуйте вівсяні пластівці, йогурт і молоко 2 хвилини до однорідності. Додайте чіа та перемішуйте 1 хвилину. Охолоджуйте 480 хвилин. Перед подачею додайте ягоди та мед.",
  "Roast tomatoes with garlic and olive oil for 20 minutes. Boil pasta for 10 minutes until al dente. Toss pasta with roasted tomatoes, basil and parmesan for 2 minutes.": "Запікайте томати з часником та оливковою олією 20 хвилин. Відваріть пасту 10 хвилин до стану al dente. Перемішуйте пасту із запеченими томатами, базиліком і пармезаном 2 хвилини.",
  "Bake salmon with lemon and herbs for 18 minutes. Cook rice for 12 minutes. Assemble bowls with rice, cucumber, avocado and salmon, then spoon over dressing for 2 minutes.": "Запікайте лосось із лимоном та травами 18 хвилин. Варіть рис 12 хвилин. Зберіть боул із рисом, огірком, авокадо та лососем, а потім додайте заправку протягом 2 хвилин.",
  "Saute onion and garlic for 5 minutes. Add spices, tomatoes and stock, then simmer with chickpeas for 12 minutes. Stir in spinach for 2 minutes before serving.": "Пасеруйте цибулю та часник 5 хвилин. Додайте спеції, томати та бульйон, потім тушкуйте з нутом 12 хвилин. Перед подачею додайте шпинат і готуйте ще 2 хвилини.",
  "Cook onion and mushrooms for 8 minutes. Toast arborio rice for 2 minutes. Add stock gradually while stirring for 20 minutes. Finish with parmesan and truffle oil for 1 minute.": "Готуйте цибулю та гриби 8 хвилин. Підсмажуйте рис арборіо 2 хвилини. Поступово додавайте бульйон і помішуйте 20 хвилин. Завершіть пармезаном і трюфельною олією протягом 1 хвилини.",
};

const reviewCommentTranslations: Record<string, string> = {
  "Perfect breakfast!": "Ідеальний сніданок!",
};

const scaleNameTranslations: Record<string, string> = {
  "Kitchen Scale": "Кухонні ваги",
  "Pantry Sense": "Розумна комора",
};

const scaleStatusTranslations: Record<string, string> = {
  SYNCED: "Синхронізовано",
  Online: "Онлайн",
  Offline: "Офлайн",
};

const unitTranslations: Record<string, string> = {
  pcs: "шт",
  pinch: "дрібка",
  tsp: "ч. л.",
};

function isUkrainian(language: string) {
  return language.toLowerCase().startsWith("uk");
}

function translate(value: string, language: string, dictionary: Record<string, string>) {
  if (!isUkrainian(language)) return value;
  return dictionary[value] ?? value;
}

export function localizeTag(tag: Tag, language: string): Tag {
  return { ...tag, name: translate(tag.name, language, tagTranslations) };
}

export function localizeIngredient(ingredient: Ingredient, language: string): Ingredient {
  return {
    ...ingredient,
    name: translate(ingredient.name, language, ingredientNameTranslations),
    description: translate(ingredient.description, language, ingredientDescriptionTranslations),
  };
}

export function localizeRecipe(recipe: Recipe, language: string): Recipe {
  return {
    ...recipe,
    title: translate(recipe.title, language, recipeTitleTranslations),
    description: translate(recipe.description, language, recipeDescriptionTranslations),
    instructions: translate(recipe.instructions, language, recipeInstructionTranslations),
    ingredients: recipe.ingredients.map((ingredient) => ({
      ...ingredient,
      ingredientName: translate(ingredient.ingredientName, language, ingredientNameTranslations),
      unit: translate(ingredient.unit, language, unitTranslations),
    })),
  };
}

export function localizeRecipeTag(tag: RecipeTag, language: string): RecipeTag {
  return {
    ...tag,
    tagName: translate(tag.tagName, language, tagTranslations),
  };
}

export function localizeReview(review: Review, language: string): Review {
  return {
    ...review,
    recipeName: review.recipeName ? translate(review.recipeName, language, recipeTitleTranslations) : review.recipeName,
    comment: translate(review.comment, language, reviewCommentTranslations),
  };
}

export function localizeUserPreference(preference: UserPreference, language: string): UserPreference {
  return {
    ...preference,
    tagName: preference.tagName ? translate(preference.tagName, language, tagTranslations) : preference.tagName,
  };
}

export function localizeSmartScaleSummary(scale: SmartScaleSummary, language: string): SmartScaleSummary {
  return {
    ...scale,
    name: translate(scale.name, language, scaleNameTranslations),
    status: translate(scale.status, language, scaleStatusTranslations),
  };
}

export function localizeSmartScaleDetails(scale: SmartScaleDetails, language: string): SmartScaleDetails {
  return {
    ...scale,
    name: translate(scale.name, language, scaleNameTranslations),
    status: translate(scale.status, language, scaleStatusTranslations),
    stockItems: scale.stockItems.map((item) => ({
      ...item,
      ingredientName: translate(item.ingredientName, language, ingredientNameTranslations),
      unit: translate(item.unit, language, unitTranslations),
    })),
  };
}
