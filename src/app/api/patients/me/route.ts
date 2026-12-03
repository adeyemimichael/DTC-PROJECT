import { NextResponse } from "next/server";
import {
  getCurrentProfile,
  updateMyProfile,
  UpdateMyProfileDto,
} from "@/lib/services/profile.service";

export async function GET() {
  try {
    const bundle = await getCurrentProfile();

    if (!bundle) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    return NextResponse.json({ data: bundle }, { status: 200 });
  } catch (err) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function PUT(request: Request) {
  try {
    const body: UpdateMyProfileDto = await request.json();
    const result = await updateMyProfile(body);

    return NextResponse.json({ data: result }, { status: 200 });
  } catch (err: any) {
    const status = err.message === "Unauthorized" ? 401 : 400;
    return NextResponse.json(
      { error: err.message || "Failed to update profile" },
      { status },
    );
  }
}

export async function PATCH(request: Request) {
  return PUT(request);
}
