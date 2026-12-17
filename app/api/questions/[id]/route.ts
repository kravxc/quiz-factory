import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { questionUpdateSchema } from '@/lib/validation/schemas';
import { ZodError } from 'zod';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const body = await request.json();
    const { id } = await params;

    // Validate input
    const validatedData = questionUpdateSchema.parse(body);

    const updatedQuestion = await prisma.question.update({
      where: { id },
      data: {
        text: validatedData.text,
        imageUrl: validatedData.imageUrl,
        difficulty: validatedData.difficulty,
      },
      include: {
        answers: true,
        source: {
          select: {
            url: true,
            title: true
          }
        }
      }
    });

    return NextResponse.json({
      success: true,
      data: updatedQuestion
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
        error: 'Failed to update question'
      },
      { status: 500 }
    );
  }
}
