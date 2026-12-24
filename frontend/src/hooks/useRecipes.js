import { useState, useEffect, useCallback } from "react";

const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

// Gives an id to any recipe without one: recipes saved before ids existed, new
// ones, and imported copies of recipes already in the collection.
const withIds = (recipes) => {
  const used = new Set();
  return recipes.map(recipe => {
    const id = recipe.id && !used.has(recipe.id) ? recipe.id : newId();
    used.add(id);
    return id === recipe.id ? recipe : { ...recipe, id };
  });
};

export function useRecipes() {
  const [recipes, setRawRecipes] = useState(() =>
    withIds(JSON.parse(localStorage.getItem("recipes") || "[]"))
  );

  const setRecipes = useCallback((update) => {
    setRawRecipes(prev => withIds(typeof update === "function" ? update(prev) : update));
  }, []);

  useEffect(() => {
    localStorage.setItem("recipes", JSON.stringify(recipes));
  }, [recipes]);

  return { recipes, setRecipes };
}
