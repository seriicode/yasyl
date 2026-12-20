import { useCallback, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { isAuthenticated } from "../utils/auth";
import { buildQuoteRequest } from "./buildQuoteRequest";
import {
  acceptQuote,
  fetchQuote,
  formatApiError,
  getQuoteBreakdown,
} from "./quotesApi";

function loginRedirectPath(location) {
  return `${location.pathname}${location.search}`;
}

export function useServerQuote({ mode, cargoService, formData, paymentFee = 0 }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [quote, setQuote] = useState(null);
  const [quoteService, setQuoteService] = useState(
    cargoService === "express" ? "express" : "economy",
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [accepting, setAccepting] = useState(false);
  const [acceptError, setAcceptError] = useState(null);

  const redirectToLogin = useCallback(() => {
    navigate(`/login?redirect=${encodeURIComponent(loginRedirectPath(location))}`);
  }, [location, navigate]);

  const loadQuote = useCallback(async () => {
    if (!isAuthenticated()) {
      redirectToLogin();
      return false;
    }
    setLoading(true);
    setError(null);
    setAcceptError(null);
    try {
      const body = buildQuoteRequest(mode, cargoService, formData);
      const next = await fetchQuote(body);
      setQuote(next);
      const preferred = cargoService === "express" ? "express" : "economy";
      if (next[preferred]?.total > 0) setQuoteService(preferred);
      else if (next.express?.total > 0) setQuoteService("express");
      else setQuoteService("economy");
      return true;
    } catch (err) {
      if (err?.status === 401 || err?.statusCode === 401) {
        redirectToLogin();
        return false;
      }
      setQuote(null);
      setError(formatApiError(err));
      return false;
    } finally {
      setLoading(false);
    }
  }, [mode, cargoService, formData, redirectToLogin]);

  const acceptSelected = useCallback(async () => {
    if (!quote?.quoteId) {
      setAcceptError("Missing quote. Please recalculate.");
      return false;
    }
    setAccepting(true);
    setAcceptError(null);
    try {
      await acceptQuote(quote.quoteId, quoteService);
      return true;
    } catch (err) {
      setAcceptError(formatApiError(err));
      return false;
    } finally {
      setAccepting(false);
    }
  }, [quote, quoteService]);

  const resetQuote = useCallback(() => {
    setQuote(null);
    setError(null);
    setAcceptError(null);
  }, []);

  return {
    quote,
    quoteService,
    setQuoteService,
    loading,
    error,
    accepting,
    acceptError,
    loadQuote,
    acceptSelected,
    resetQuote,
    breakdown: getQuoteBreakdown(quote, quoteService, paymentFee),
  };
}
