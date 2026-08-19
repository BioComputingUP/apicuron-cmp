import {
  Inject,
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { eq } from 'drizzle-orm';
import {
  DatabaseConnectionToken,
  type DBClient,
} from '../database/database.providers';
import { adminAccounts } from '../database/schema/schema';
import {
  SetupResponseDto,
  LoginResponseDto,
  NeedsSetupResponseDto,
} from './dto/admin-auth.dto';

@Injectable()
export class AdminAuthService {
  constructor(
    @Inject(DatabaseConnectionToken) private readonly db: DBClient,
    private readonly jwtService: JwtService,
  ) {}

  async needsSetup(): Promise<NeedsSetupResponseDto> {
    const existingAdmins = await this.db.select().from(adminAccounts).limit(1);
    return { needsSetup: existingAdmins.length === 0 };
  }

  async setup(
    username: string,
    passwordPlain: string,
  ): Promise<SetupResponseDto> {
    const existingAdmins = await this.db.select().from(adminAccounts).limit(1);
    if (existingAdmins.length > 0) {
      throw new ConflictException('Admin account already exists');
    }

    const hashedPassword = await bcrypt.hash(passwordPlain, 10);
    const [newAdmin] = await this.db
      .insert(adminAccounts)
      .values({ username, password: hashedPassword })
      .returning();

    return { id: newAdmin.id, username: newAdmin.username };
  }

  async login(
    username: string,
    passwordPlain: string,
  ): Promise<LoginResponseDto> {
    const [admin] = await this.db
      .select()
      .from(adminAccounts)
      .where(eq(adminAccounts.username, username))
      .limit(1);

    if (!admin) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isMatch = await bcrypt.compare(passwordPlain, admin.password);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = { sub: admin.id, username: admin.username };
    return {
      access_token: await this.jwtService.signAsync(payload),
    };
  }
}
