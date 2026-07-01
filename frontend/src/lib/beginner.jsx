import { createContext, useContext, useEffect, useState } from "react";

const BeginnerContext = createContext({ on: true, toggle: () => {} });

const KEY = "molvix.beginnerMode";

export function BeginnerProvider({ children }) {
  const [on, setOn] = useState(() => {
    if (typeof window === "undefined") return true;
    const v = window.localStorage.getItem(KEY);
    return v === null ? true : v === "1";
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(KEY, on ? "1" : "0");
    } catch (err) {
      console.warn("BeginnerProvider: could not persist beginner mode", err);
    }
  }, [on]);

  const toggle = () => setOn((v) => !v);

  return (
    <BeginnerContext.Provider value={{ on, toggle }}>
      {children}
    </BeginnerContext.Provider>
  );
}

export function useBeginner() {
  return useContext(BeginnerContext);
}
