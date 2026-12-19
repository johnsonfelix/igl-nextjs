import { NextResponse } from "next/server";
import prisma from "@/app/lib/prisma";
import { getAuthenticatedUser } from "@/app/lib/auth";

function toNullableString(val: unknown): string | null | undefined {
  if (val === undefined) return undefined;
  if (val === null) return null;
  if (typeof val !== "string") return undefined;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function parseEstablishedDate(val: unknown): Date | null | undefined {
  if (val === undefined) return undefined;
  if (val === null || val === "") return null;
  const raw = String(val).trim();
  if (!raw) return null;
  if (/^\d{4}$/.test(raw)) {
    const year = Number(raw);
    if (year >= 1800 && year <= new Date().getFullYear() + 1) {
      return new Date(Date.UTC(year, 0, 1));
    }
    return undefined;
  }
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export async function PATCH(req: Request) {
  try {
    const authUser = await getAuthenticatedUser(req);
    if (!authUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Only the owning company account can edit the parent company profile
    const company = await prisma.company.findFirst({
      where: { userId: authUser.id },
      include: { location: true },
    });

    if (!company) {
      const branch = await prisma.branch.findFirst({
        where: { userId: authUser.id },
        select: { id: true },
      });
      if (branch) {
        return NextResponse.json(
          { error: "Branch accounts cannot edit the main company profile." },
          { status: 403 }
        );
      }
      return NextResponse.json(
        { error: "No linked company profile found." },
        { status: 404 }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }

    const data: Record<string, unknown> = {};

    if (body.name !== undefined) {
      const name = typeof body.name === "string" ? body.name.trim() : "";
      if (!name) {
        return NextResponse.json(
          { error: "Company name is required." },
          { status: 400 }
        );
      }
      data.name = name;
    }

    if (body.website !== undefined) data.website = toNullableString(body.website);
    if (body.size !== undefined) data.size = toNullableString(body.size);
    if (body.about !== undefined) data.about = toNullableString(body.about);
    if (body.sector !== undefined) data.sector = toNullableString(body.sector);
    if (body.taxNumber !== undefined) data.taxNumber = toNullableString(body.taxNumber);
    if (body.directors !== undefined) data.directors = toNullableString(body.directors);
    if (body.designation !== undefined) data.designation = toNullableString(body.designation);
    if (body.participationYears !== undefined) {
      data.participationYears = toNullableString(body.participationYears);
    }
    if (body.scopeOfBusiness !== undefined) {
      data.scopeOfBusiness = toNullableString(body.scopeOfBusiness);
    }
    if (body.servicesOffered !== undefined) {
      data.servicesOffered = toNullableString(body.servicesOffered);
    }

    if (body.established !== undefined) {
      const parsed = parseEstablishedDate(body.established);
      if (body.established !== null && body.established !== "" && parsed === undefined) {
        return NextResponse.json(
          { error: "Established year must be a valid 4-digit year or date." },
          { status: 400 }
        );
      }
      if (parsed !== undefined) {
        data.established = parsed;
      }
    }

    if (body.logoUrl !== undefined) {
      const logo = toNullableString(body.logoUrl);
      if (logo !== null && logo !== undefined && !/^https?:\/\//i.test(logo)) {
        return NextResponse.json(
          { error: "Invalid logo URL." },
          { status: 400 }
        );
      }
      if (logo !== undefined) {
        data.logoUrl = logo;
      }
    }

    const locInput = body.location;
    if (locInput && typeof locInput === "object") {
      const address = toNullableString(locInput.address);
      const city = toNullableString(locInput.city);
      const state = toNullableString(locInput.state);
      const country = toNullableString(locInput.country);
      const zipCode = toNullableString(locInput.zipCode);
      const phone = toNullableString(locInput.phone);
      const fax = toNullableString(locInput.fax);
      const email = toNullableString(locInput.email);
      const contactPerson = toNullableString(locInput.contactPerson);
      const contactPersonDesignation = toNullableString(
        locInput.contactPersonDesignation
      );
      const mobile = toNullableString(locInput.mobile);
      const skype = toNullableString(locInput.skype);
      const wechat = toNullableString(locInput.wechat);

      data.location = {
        upsert: {
          create: {
            address: address ?? "",
            city: city ?? "",
            state: state ?? null,
            country: country ?? "",
            zipCode: zipCode ?? null,
            phone: phone ?? null,
            fax: fax ?? null,
            email: email ?? null,
            contactPerson: contactPerson ?? null,
            contactPersonDesignation: contactPersonDesignation ?? null,
            mobile: mobile ?? null,
            skype: skype ?? null,
            wechat: wechat ?? null,
          },
          update: {
            ...(address !== undefined ? { address: address ?? "" } : {}),
            ...(city !== undefined ? { city: city ?? "" } : {}),
            ...(state !== undefined ? { state } : {}),
            ...(country !== undefined ? { country: country ?? "" } : {}),
            ...(zipCode !== undefined ? { zipCode } : {}),
            ...(phone !== undefined ? { phone } : {}),
            ...(fax !== undefined ? { fax } : {}),
            ...(email !== undefined ? { email } : {}),
            ...(contactPerson !== undefined ? { contactPerson } : {}),
            ...(contactPersonDesignation !== undefined
              ? { contactPersonDesignation }
              : {}),
            ...(mobile !== undefined ? { mobile } : {}),
            ...(skype !== undefined ? { skype } : {}),
            ...(wechat !== undefined ? { wechat } : {}),
          },
        },
      };
    }

    const updated = await prisma.company.update({
      where: { id: company.id },
      data,
      include: { location: true, services: true },
    });

    // Also update user's display name if contactPerson was provided and user has no name? No, keep user account name independent.
    return NextResponse.json({
      success: true,
      message: "Company profile updated successfully.",
      company: {
        id: updated.id,
        name: updated.name,
        memberId: updated.memberId,
        memberType: updated.memberType,
        purchasedMembership: updated.purchasedMembership,
        website: updated.website,
        established: updated.established ? updated.established.toISOString() : null,
        size: updated.size,
        about: updated.about,
        memberSince: updated.memberSince ? updated.memberSince.toISOString() : null,
        memberFromYear: updated.memberFromYear,
        membershipExpiresAt: updated.membershipExpiresAt
          ? updated.membershipExpiresAt.toISOString()
          : null,
        sector: updated.sector,
        taxNumber: updated.taxNumber,
        logoUrl: updated.logoUrl,
        isVerified: updated.isVerified,
        status: updated.status,
        directors: updated.directors,
        designation: updated.designation,
        participationYears: updated.participationYears,
        scopeOfBusiness: updated.scopeOfBusiness,
        servicesOffered: updated.servicesOffered,
        services: updated.services?.map((s) => s.type) || [],
        location: updated.location
          ? {
              address: updated.location.address,
              city: updated.location.city,
              state: updated.location.state,
              country: updated.location.country,
              zipCode: updated.location.zipCode,
              phone: updated.location.phone,
              fax: updated.location.fax,
              email: updated.location.email,
              contactPerson: updated.location.contactPerson,
              contactPersonDesignation: updated.location.contactPersonDesignation,
              mobile: updated.location.mobile,
              skype: updated.location.skype,
              wechat: updated.location.wechat,
            }
          : null,
      },
    });
  } catch (error) {
    console.error("Update company profile error:", error);
    return NextResponse.json(
      { error: "Failed to update company profile. Please try again." },
      { status: 500 }
    );
  }
}
