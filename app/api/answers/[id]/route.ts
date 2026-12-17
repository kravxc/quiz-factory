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

    const updatedAnswer = await prisma.answer.update({
      where: { id },
      data: {
        text: validatedData.text,
        isCorrect: validatedData.isCorrect,
        imageUrl: validatedData.imageUrl,
      }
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
