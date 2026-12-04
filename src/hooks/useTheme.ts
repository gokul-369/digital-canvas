import { useAppContext } from "../context/AppContext";

function useTheme() {
  const { theme, themeMode, setThemeMode, themeClassSet, toggleTheme } =
    useAppContext();
  return {
    theme,
    themeMode,
    setThemeMode,
    themeClassSet,
    toggleTheme,
  };
}

export default useTheme;
