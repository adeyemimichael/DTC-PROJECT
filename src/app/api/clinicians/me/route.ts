import { NextResponse } from "next/server";
import {
  getCurrentClinicianProfile,
  updateMyClinicianProfile,
  UpdateMyClinicianDto,
} from "@/lib/services/clinician.service";

export async function GET() {
  try {
    const bundle = await getCurrentClinicianProfile();

    if (!bundle) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    return NextResponse.json({ data: bundle }, { status: 200 });
  } catch (err: any) {
    const status = err?.message === "Forbidden" ? 403 : 400;
    return NextResponse.json(
      { error: err?.message || "Invalid request" },
      { status },
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body: UpdateMyClinicianDto = await request.json();
    const result = await updateMyClinicianProfile(body);

    return NextResponse.json({ data: result }, { status: 200 });
  } catch (err: any) {
    const status =
      err.message === "Unauthorized"
        ? 401
        : err.message === "Forbidden"
          ? 403
          : 400;
    return NextResponse.json(
      { error: err.message || "Failed to update clinician profile" },
      { status },
    );
  }
}

export async function PATCH(request: Request) {
  return PUT(request);
}
