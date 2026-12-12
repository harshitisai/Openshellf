import { createServerFn } from "@tanstack/react-start";
import { notFound } from "@tanstack/react-router";
import { z } from "zod";
import { fetchCompanyProfile, fetchPublishedCompanies } from "./companies.server";

export const listCompanies = createServerFn({ method: "GET" }).handler(async () =>
  fetchPublishedCompanies(),
);

export const getCompany = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ slug: z.string().min(1).max(120) }).parse(d))
  .handler(async ({ data }) => {
    const found = await fetchCompanyProfile(data.slug);
    if (!found) throw notFound();
    return found;
  });
