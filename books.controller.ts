@Controller("books")
export class BooksController {
  constructor(private booksService: BooksService) {}
 
  @Get()
  findAll(
    @Query("genreId") genreId?: string,
    @Query("search") search?: string,
    @Query("page") page?: string,
    @Query("limit") limit?: string,
  ) {
    return this.booksService.findAll(genreId, search, Number(page)  1, Number(limit)  20);
  }
 
  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("LIBRARIAN")
  create(@Body() dto: CreateBookDto) { return this.booksService.create(dto); }
}