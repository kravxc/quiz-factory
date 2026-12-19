import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { answerUpdateSchema } from '@/lib/validation/schemas';
import { ZodError } from 'zod';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const body = await request.json();
    const { id } = await params;

    // Validate input
    const validatedData = answerUpdateSchema.parse(body);

    // Build update data with only provided fields
    const updateData: {
      text?: string;
      isCorrect?: boolean;
      imageUrl?: string | null;
    } = {};

    if (validatedData.text !== undefined) {
      updateData.text = validatedData.text;
    }
    if (validatedData.isCorrect !== undefined) {
      updateData.isCorrect = validatedData.isCorrect;
    }
    if (validatedData.imageUrl !== undefined) {
      updateData.imageUrl = validatedData.imageUrl;
    }

    const updatedAnswer = await prisma.answer.update({
      where: { id },
      data: updateData
    });

    return NextResponse.json({
      success: true,
      data: updatedAnswer
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid input data',
          details: error.issues
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: 'Failed to update answer'
      },
      { status: 500 }
    );
  }
}
