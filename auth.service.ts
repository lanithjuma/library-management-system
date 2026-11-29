@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService, private jwt: JwtService) {}
 
  async register(dto: RegisterDto) {
    const hashed = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: { email: dto.email, password: hashed },
    });
    return this.issueToken(user);
  }
 
  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user || !(await bcrypt.compare(dto.password, user.password))) {
      throw new UnauthorizedException("Invalid credentials");
    }
    return this.issueToken(user);
  }
 
  private issueToken(user: { id: number; role: string }) {
    return { access_token: this.jwt.sign({ sub: user.id, role: user.role }) };
  }
}
 
// auth.controller.ts
@Controller("auth")
export class AuthController {
  constructor(private authService: AuthService) {}
 
  @Post("register") register(@Body() dto: RegisterDto) { return this.authService.register(dto); }
  @Post("login") login(@Body() dto: LoginDto) { return this.authService.login(dto); }
}