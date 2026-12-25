
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { randomInt } from 'crypto';

import { CredentialRepository } from './credential.repository';
import { ChangePasswordDto } from './dtos/change-password.dto';
import { ForgotPasswordDto } from './dtos/forgot-password.dto';
import { VerifyResetCodeDto } from './dtos/verify-reset-code.dto';
import { ResetPasswordDto } from './dtos/reset-password.dto';
import { Roles } from '../enum/roles.enum';
import { ChangeRoleDto } from './dtos/change-role.dto';

interface DemoResetState {
  requestedAt: number;
  expiresAt: number;
  failedAttempts: number;
  ready: boolean;
  used: boolean;
  busy: boolean;
}

@Injectable()
export class CredentialService {
  // Controles en memoria para la demostración local.
  private readonly demoResetStates = new Map<string, DemoResetState>();

  private readonly resetCodeLifetimeMs = 10 * 60 * 1000;
  private readonly resetRequestCooldownMs = 60 * 1000;
  private readonly maxResetAttempts = 5;

  constructor(
    private readonly credentialRepository: CredentialRepository,
  ) {}

  async getAllCredentialsService() {
    return this.credentialRepository.getAllCredentialsRepository();
  }

  async getCredentialByIdService(uuid: string) {
    const credential =
      await this.credentialRepository.getCredentialByIdRepository(uuid);

    if (!credential) {
      throw new NotFoundException('Credencial no encontrada.');
    }

    return credential;
  }

  async getCredentialByPhoneService(phone: string) {
    const credential =
      await this.credentialRepository.getCredentialByPhoneRepository(phone);

    if (!credential) {
      throw new NotFoundException('Usuario no encontrado.');
    }

    return credential;
  }

  async patchChangePasswordService(
    uuid: string,
    dto: ChangePasswordDto,
    userLogged: any,
  ) {
    const credential =
      await this.credentialRepository.getCredentialByIdRepository(uuid);

    if (!credential) {
      throw new NotFoundException('Credencial no encontrada.');
    }

    if (!credential.isActive) {
      throw new ConflictException('La cuenta está desactivada.');
    }

    if (
      userLogged.role !== Roles.ADMIN &&
      userLogged.credential_uuid !== uuid
    ) {
      throw new UnauthorizedException('No autorizado.');
    }

    const credentialWithPassword =
      await this.credentialRepository.getCredentialByPhoneRepository(
        credential.phone,
      );

    if (!credentialWithPassword) {
      throw new NotFoundException('Credencial no encontrada.');
    }

    const isValidPassword = await bcrypt.compare(
      dto.currentPassword,
      credentialWithPassword.password,
    );

    if (!isValidPassword) {
      throw new BadRequestException('Contraseña actual incorrecta.');
    }

    if (dto.newPassword !== dto.confirmNewPassword) {
      throw new BadRequestException('Las contraseñas no coinciden.');
    }

    const hashedPassword = await bcrypt.hash(dto.newPassword, 10);

    return this.credentialRepository.patchChangePasswordRepository(
      credentialWithPassword,
      hashedPassword,
    );
  }

  async deleteCredentialService(uuid: string, userLogged: any) {
    const credential =
      await this.credentialRepository.getCredentialByIdRepository(uuid);

    if (!credential) {
      throw new NotFoundException('Credencial no encontrada.');
    }

    if (
      userLogged.role !== Roles.ADMIN &&
      userLogged.credential_uuid !== uuid
    ) {
      throw new UnauthorizedException('No autorizado.');
    }

    if (!credential.isActive) {
      throw new ConflictException('La cuenta ya está desactivada.');
    }

    return this.credentialRepository.deactivateCredentialAndUserRepository(
      credential,
    );
  }

  async activateCredentialService(uuid: string) {
    const credential =
      await this.credentialRepository.getCredentialByIdRepository(uuid);

    if (!credential) {
      throw new NotFoundException('Credencial no encontrada.');
    }

    if (credential.isActive) {
      throw new ConflictException('La cuenta ya está activa.');
    }

    return this.credentialRepository.activateCredentialAndUserRepository(
      credential,
    );
  }

  async putChangeUserRole(uuid: string, dto: ChangeRoleDto) {
    const credential =
      await this.credentialRepository.getCredentialByIdRepository(uuid);

    if (!credential) {
      throw new NotFoundException('Credencial no encontrada.');
    }

    if (credential.role === dto.role) {
      throw new ConflictException('El usuario ya tiene ese rol.');
    }

    return this.credentialRepository.putChangeUserRoleRepository(
      credential,
      dto,
    );
  }

  // =====================================================
  // PASSWORD RECOVERY - LOCAL DEMONSTRATION
  // =====================================================

  // Bloquea la recuperación de demostración en producción.
  private ensureDemoResetEnabled(): void {
    if (
      process.env.NODE_ENV !== 'development' ||
      process.env.ENABLE_DEMO_PASSWORD_RESET !== 'true'
    ) {
      throw new ForbiddenException(
        'La recuperación de contraseña no está disponible temporalmente.',
      );
    }
  }

  // Elimina estados expirados de la memoria.
  private removeExpiredDemoStates(now: number): void {
    for (const [phone, state] of this.demoResetStates) {
      if (!state.busy && state.expiresAt <= now) {
        this.demoResetStates.delete(phone);
      }
    }
  }

  // Genera un código temporal de recuperación.
  async forgotPasswordService(dto: ForgotPasswordDto) {
    this.ensureDemoResetEnabled();

    const now = Date.now();

    this.removeExpiredDemoStates(now);

    const previous = this.demoResetStates.get(dto.phone);

    // Limita las solicitudes consecutivas.
    if (
      previous &&
      (
        previous.busy ||
        now - previous.requestedAt < this.resetRequestCooldownMs
      )
    ) {
      throw new HttpException(
        'Espera antes de solicitar otro código.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const state: DemoResetState = {
      requestedAt: now,
      expiresAt: now + this.resetCodeLifetimeMs,
      failedAttempts: 0,
      ready: false,
      used: false,
      busy: true,
    };

    this.demoResetStates.set(dto.phone, state);

    try {
      const credential =
        await this.credentialRepository.getCredentialByPhoneRepository(
          dto.phone,
        );

      // Solo permite recuperar cuentas existentes y activas.
      if (!credential || !credential.isActive) {
        return {
          message:
            'Si el celular está registrado y activo, se generará un código de recuperación.',
        };
      }

      // Generación criptográficamente segura.
      const resetCode = randomInt(100000, 1000000).toString();

      // El código expira después de 10 minutos.
      const resetCodeExpiresAt = new Date(state.expiresAt);

      await this.credentialRepository.saveResetCodeRepository(
        credential,
        resetCode,
        resetCodeExpiresAt,
      );

      state.ready = true;

      // TODO: Integrar un proveedor de SMS, WhatsApp o correo.
      // El código solo se devuelve durante la demostración local.
      // Nunca devolver el código en una API pública.

      return {
        message:
          'Código de recuperación generado correctamente (demostración local).',
        resetCode,
      };
    } finally {
      state.busy = false;
    }
  }

  // Valida el código y controla los intentos fallidos.
  private async validateDemoResetCode(
    phone: string,
    code: string,
  ) {
    const state = this.demoResetStates.get(phone);

    if (
      !state ||
      !state.ready ||
      state.used ||
      state.busy ||
      state.expiresAt <= Date.now()
    ) {
      throw new BadRequestException(
        'Código inválido o expirado.',
      );
    }

    if (state.failedAttempts >= this.maxResetAttempts) {
      throw new HttpException(
        'Demasiados intentos. Solicita un nuevo código.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const credential =
      await this.credentialRepository.getCredentialByPhoneRepository(
        phone,
      );

    // Comprueba nuevamente el estado tras consultar la base de datos.
    if (
      this.demoResetStates.get(phone) !== state ||
      state.used ||
      state.busy ||
      state.expiresAt <= Date.now()
    ) {
      throw new BadRequestException(
        'Código inválido o expirado.',
      );
    }

    if (state.failedAttempts >= this.maxResetAttempts) {
      throw new HttpException(
        'Demasiados intentos. Solicita un nuevo código.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    if (
      !credential ||
      !credential.isActive ||
      !credential.resetCode ||
      !credential.resetCodeExpiresAt ||
      credential.resetCodeExpiresAt <= new Date()
    ) {
      throw new BadRequestException(
        'Código inválido o expirado.',
      );
    }

    if (credential.resetCode !== code) {
      state.failedAttempts += 1;

      throw new BadRequestException(
        'Código inválido o expirado.',
      );
    }

    return { credential, state };
  }

  // Verifica el código recibido por el usuario.
  async verifyResetCodeService(dto: VerifyResetCodeDto) {
    this.ensureDemoResetEnabled();

    await this.validateDemoResetCode(
      dto.phone,
      dto.code,
    );

    return {
      message: 'Código verificado correctamente.',
    };
  }

  // Restablece la contraseña e invalida el código utilizado.
  async resetPasswordService(dto: ResetPasswordDto) {
    this.ensureDemoResetEnabled();

    if (dto.newPassword !== dto.confirmNewPassword) {
      throw new BadRequestException(
        'Las contraseñas no coinciden.',
      );
    }

    const { credential, state } =
      await this.validateDemoResetCode(
        dto.phone,
        dto.code,
      );

    // Impide utilizar el mismo código simultáneamente.
    if (
      this.demoResetStates.get(dto.phone) !== state ||
      state.used ||
      state.busy ||
      state.expiresAt <= Date.now() ||
      state.failedAttempts >= this.maxResetAttempts
    ) {
      throw new BadRequestException(
        'Código inválido o expirado.',
      );
    }

    // Marca el código como utilizado.
    state.used = true;
    state.busy = true;

    try {
      const hashedPassword = await bcrypt.hash(
        dto.newPassword,
        10,
      );

      // Invalida el código almacenado en la base de datos.
      await this.credentialRepository.saveResetCodeRepository(
        credential,
        dto.code,
        new Date(0),
      );

      return await this.credentialRepository.patchChangePasswordRepository(
        credential,
        hashedPassword,
      );
    } finally {
      state.busy = false;
    }
  }
}
