import { createServerFn } from "@tanstack/react-start";
import { notFound } from "@tanstack/react-router";
import { z } from "zod";
import { fetchCaseBySlug, fetchPublishedCases } from "./cases.server";

export const listCases = createServerFn({ method: "GET" }).handler(async () => fetchPublishedCases());

export const getCase = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ slug: z.string().min(1).max(120) }).parse(d))
  .handler(async ({ data }) => {
    const found = await fetchCaseBySlug(data.slug);
    if (!found) throw notFound();
    return found;
  });
