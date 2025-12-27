import { FastifyError, FastifyRequest, FastifyReply } from "fastify";
import { ZodError } from "zod";
import { ErrorResponseDto } from "../../application/dtos/search-request.dto";

export async function errorHandler(
	error: FastifyError,
	request: FastifyRequest,
	reply: FastifyReply
) {
	request.log.error(error);

	if (error instanceof ZodError) {
		const response: ErrorResponseDto = {
			success: false,
			error: {
				message: "Validation error",
				code: "VALIDATION_ERROR",
				details: error.errors,
			},
		};
		return reply.code(400).send(response);
	}

	if (error.statusCode) {
		const response: ErrorResponseDto = {
			success: false,
			error: {
				message: error.message,
				code: error.code,
			},
		};
		return reply.code(error.statusCode).send(response);
	}

	const response: ErrorResponseDto = {
		success: false,
		error: {
			message: "Internal server error",
			code: "INTERNAL_ERROR",
		},
	};

	return reply.code(500).send(response);
}
