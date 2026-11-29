// genres/genres.service.ts
@Injectable()
export class GenresService {
  constructor(private prisma: PrismaService) {}
 
  findAll() { return this.prisma.genre.findMany(); }
  findOne(id: number) { return this.prisma.genre.findUnique({ where: { id } }); }
  create(dto: CreateGenreDto) { return this.prisma.genre.create({ data: dto }); }
  update(id: number, dto: UpdateGenreDto) {
    return this.prisma.genre.update({ where: { id }, data: dto });
  }
  remove(id: number) { return this.prisma.genre.delete({ where: { id } }); }
}
 
// genres/genres.controller.ts
@Controller("genres")
export class GenresController {
  constructor(private genresService: GenresService) {}
 
  @Get() findAll() { return this.genresService.findAll(); }
  @Get(":id") findOne(@Param("id") id: string) { return this.genresService.findOne(+id); }
 
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("LIBRARIAN")
  create(@Body() dto: CreateGenreDto) { return this.genresService.create(dto); }
}