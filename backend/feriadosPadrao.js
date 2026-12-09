// Vetor padrão de feriados (nacionais e estaduais/municipais configurados no projeto)
const FERIADOS_PADRAO = [
  {
    "data": "2025-01-01",
    "descricao": "Confraternização Universal"
  },
  {
    "data": "2025-04-18",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2025-04-21",
    "descricao": "Tiradentes"
  },
  {
    "data": "2025-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2025-06-19",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2025-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2025-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2025-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2025-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2025-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2025-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2025-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2025-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2025-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2026-01-01",
    "descricao": "Confraternização Universal"
  },
  {
    "data": "2026-04-03",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2026-04-21",
    "descricao": "Tiradentes"
  },
  {
    "data": "2026-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2026-06-04",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2026-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2026-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2026-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2026-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2026-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2026-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2026-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2026-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2026-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2027-01-01",
    "descricao": "Confraternização Universal"
  },
  {
    "data": "2027-03-26",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2027-04-21",
    "descricao": "Tiradentes"
  },
  {
    "data": "2027-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2027-05-27",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2027-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2027-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2027-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2027-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2027-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2027-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2027-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2027-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2027-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2028-01-01",
    "descricao": "Confraternização Universal"
  },
  {
    "data": "2028-04-14",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2028-04-21",
    "descricao": "Tiradentes"
  },
  {
    "data": "2028-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2028-06-15",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2028-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2028-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2028-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2028-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2028-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2028-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2028-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2028-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2028-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2029-01-01",
    "descricao": "Confraternização Universal"
  },
  {
    "data": "2029-03-30",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2029-04-21",
    "descricao": "Tiradentes"
  },
  {
    "data": "2029-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2029-05-31",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2029-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2029-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2029-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2029-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2029-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2029-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2029-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2029-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2029-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2030-01-01",
    "descricao": "Confraternização Universal"
  },
  {
    "data": "2030-04-19",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2030-04-21",
    "descricao": "Tiradentes"
  },
  {
    "data": "2030-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2030-06-20",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2030-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2030-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2030-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2030-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2030-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2030-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2030-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2030-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2030-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2031-01-01",
    "descricao": "Confraternização Universal"
  },
  {
    "data": "2031-04-11",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2031-04-13",
    "descricao": "Tiradentes"
  },
  {
    "data": "2031-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2031-06-12",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2031-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2031-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2031-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2031-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2031-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2031-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2031-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2031-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2031-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2032-01-01",
    "descricao": "Confraternização Universal"
  },
  {
    "data": "2032-03-26",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2032-03-28",
    "descricao": "Tiradentes"
  },
  {
    "data": "2032-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2032-05-27",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2032-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2032-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2032-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2032-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2032-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2032-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2032-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2032-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2032-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2033-01-01",
    "descricao": "Confraternização Universal"
  },
  {
    "data": "2033-04-15",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2033-04-17",
    "descricao": "Tiradentes"
  },
  {
    "data": "2033-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2033-06-16",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2033-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2033-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2033-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2033-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2033-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2033-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2033-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2033-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2033-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2034-01-01",
    "descricao": "Confraternização Universal"
  },
  {
    "data": "2034-04-07",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2034-04-09",
    "descricao": "Tiradentes"
  },
  {
    "data": "2034-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2034-06-08",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2034-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2034-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2034-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2034-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2034-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2034-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2034-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2034-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2034-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2035-01-01",
    "descricao": "Confraternização Universal"
  },
  {
    "data": "2035-03-23",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2035-03-25",
    "descricao": "Tiradentes"
  },
  {
    "data": "2035-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2035-05-24",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2035-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2035-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2035-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2035-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2035-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2035-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2035-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2035-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2035-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2036-01-01",
    "descricao": "Confraternização Universal"
  },
  {
    "data": "2036-04-11",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2036-04-13",
    "descricao": "Tiradentes"
  },
  {
    "data": "2036-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2036-06-12",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2036-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2036-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2036-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2036-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2036-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2036-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2036-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2036-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2036-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2037-01-01",
    "descricao": "Confraternização Universal"
  },
  {
    "data": "2037-04-03",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2037-04-05",
    "descricao": "Tiradentes"
  },
  {
    "data": "2037-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2037-06-04",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2037-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2037-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2037-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2037-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2037-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2037-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2037-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2037-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2037-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2038-01-01",
    "descricao": "Confraternização Universal"
  },
  {
    "data": "2038-04-23",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2038-04-25",
    "descricao": "Tiradentes"
  },
  {
    "data": "2038-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2038-06-24",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2038-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2038-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2038-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2038-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2038-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2038-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2038-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2038-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2038-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2039-01-01",
    "descricao": "Confraternização Universal"
  },
  {
    "data": "2039-04-08",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2039-04-10",
    "descricao": "Tiradentes"
  },
  {
    "data": "2039-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2039-06-09",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2039-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2039-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2039-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2039-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2039-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2039-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2039-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2039-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2039-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2040-01-01",
    "descricao": "Confraternização Universal"
  },
  {
    "data": "2040-03-30",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2040-04-01",
    "descricao": "Tiradentes"
  },
  {
    "data": "2040-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2040-05-31",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2040-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2040-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2040-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2040-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2040-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2040-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2040-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2040-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2040-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2041-01-01",
    "descricao": "Confraternização Universal"
  },
  {
    "data": "2041-04-19",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2041-04-21",
    "descricao": "Tiradentes"
  },
  {
    "data": "2041-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2041-06-20",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2041-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2041-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2041-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2041-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2041-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2041-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2041-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2041-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2041-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2042-01-01",
    "descricao": "Confraternização Universal"
  },
  {
    "data": "2042-04-04",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2042-04-06",
    "descricao": "Tiradentes"
  },
  {
    "data": "2042-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2042-06-05",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2042-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2042-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2042-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2042-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2042-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2042-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2042-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2042-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2042-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2043-03-27",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2043-03-29",
    "descricao": "Tiradentes"
  },
  {
    "data": "2043-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2043-05-28",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2043-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2043-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2043-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2043-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2043-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2043-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2043-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2043-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2043-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2044-04-15",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2044-04-17",
    "descricao": "Tiradentes"
  },
  {
    "data": "2044-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2044-06-16",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2044-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2044-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2044-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2044-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2044-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2044-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2044-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2044-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2044-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2045-04-07",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2045-04-09",
    "descricao": "Tiradentes"
  },
  {
    "data": "2045-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2045-06-08",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2045-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2045-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2045-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2045-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2045-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2045-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2045-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2045-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2045-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2046-03-23",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2046-03-25",
    "descricao": "Tiradentes"
  },
  {
    "data": "2046-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2046-05-24",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2046-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2046-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2046-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2046-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2046-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2046-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2046-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2046-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2046-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2047-04-12",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2047-04-14",
    "descricao": "Tiradentes"
  },
  {
    "data": "2047-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2047-06-13",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2047-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2047-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2047-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2047-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2047-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2047-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2047-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2047-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2047-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2048-04-03",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2048-04-05",
    "descricao": "Tiradentes"
  },
  {
    "data": "2048-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2048-06-04",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2048-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2048-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2048-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2048-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2048-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2048-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2048-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2048-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2048-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2049-04-16",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2049-04-18",
    "descricao": "Tiradentes"
  },
  {
    "data": "2049-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2049-06-17",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2049-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2049-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2049-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2049-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2049-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2049-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2049-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2049-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2049-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2050-04-08",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2050-04-10",
    "descricao": "Tiradentes"
  },
  {
    "data": "2050-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2050-06-09",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2050-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2050-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2050-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2050-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2050-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2050-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2050-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2050-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2050-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2051-03-31",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2051-04-02",
    "descricao": "Tiradentes"
  },
  {
    "data": "2051-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2051-06-01",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2051-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2051-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2051-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2051-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2051-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2051-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2051-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2051-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2051-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2052-04-19",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2052-04-21",
    "descricao": "Tiradentes"
  },
  {
    "data": "2052-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2052-06-20",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2052-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2052-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2052-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2052-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2052-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2052-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2052-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2052-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2052-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2053-04-04",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2053-04-06",
    "descricao": "Tiradentes"
  },
  {
    "data": "2053-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2053-06-05",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2053-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2053-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2053-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2053-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2053-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2053-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2053-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2053-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2053-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2054-03-27",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2054-03-29",
    "descricao": "Tiradentes"
  },
  {
    "data": "2054-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2054-05-28",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2054-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2054-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2054-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2054-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2054-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2054-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2054-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2054-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2054-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2055-04-16",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2055-04-18",
    "descricao": "Tiradentes"
  },
  {
    "data": "2055-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2055-06-17",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2055-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2055-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2055-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2055-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2055-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2055-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2055-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2055-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2055-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2056-03-31",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2056-04-02",
    "descricao": "Tiradentes"
  },
  {
    "data": "2056-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2056-06-01",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2056-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2056-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2056-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2056-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2056-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2056-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2056-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2056-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2056-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2057-04-20",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2057-04-22",
    "descricao": "Tiradentes"
  },
  {
    "data": "2057-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2057-06-21",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2057-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2057-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2057-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2057-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2057-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2057-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2057-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2057-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2057-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2058-04-12",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2058-04-14",
    "descricao": "Tiradentes"
  },
  {
    "data": "2058-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2058-06-13",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2058-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2058-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2058-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2058-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2058-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2058-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2058-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2058-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2058-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2059-03-28",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2059-03-30",
    "descricao": "Tiradentes"
  },
  {
    "data": "2059-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2059-05-29",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2059-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2059-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2059-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2059-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2059-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2059-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2059-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2059-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2059-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2060-04-16",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2060-04-18",
    "descricao": "Tiradentes"
  },
  {
    "data": "2060-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2060-06-17",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2060-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2060-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2060-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2060-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2060-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2060-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2060-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2060-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2060-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2061-04-08",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2061-04-10",
    "descricao": "Tiradentes"
  },
  {
    "data": "2061-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2061-06-09",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2061-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2061-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2061-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2061-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2061-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2061-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2061-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2061-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2061-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2062-03-24",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2062-03-26",
    "descricao": "Tiradentes"
  },
  {
    "data": "2062-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2062-05-25",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2062-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2062-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2062-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2062-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2062-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2062-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2062-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2062-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2062-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2063-04-13",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2063-04-15",
    "descricao": "Tiradentes"
  },
  {
    "data": "2063-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2063-06-14",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2063-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2063-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2063-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2063-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2063-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2063-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2063-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2063-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2063-12-25",
    "descricao": "Natal"
  },
  {
    "data": "2064-04-04",
    "descricao": "Sexta-feira Santa"
  },
  {
    "data": "2064-04-06",
    "descricao": "Tiradentes"
  },
  {
    "data": "2064-05-01",
    "descricao": "Dia do Trabalhador"
  },
  {
    "data": "2064-06-05",
    "descricao": "Corpus Christi"
  },
  {
    "data": "2064-09-07",
    "descricao": "Independência do Brasil"
  },
  {
    "data": "2064-10-11",
    "descricao": "Divisão do Estado"
  },
  {
    "data": "2064-10-12",
    "descricao": "Nossa Senhora Aparecida"
  },
  {
    "data": "2064-11-02",
    "descricao": "Finados"
  },
  {
    "data": "2064-11-15",
    "descricao": "Proclamação da República"
  },
  {
    "data": "2064-11-20",
    "descricao": "Dia da Consciência Negra"
  },
  {
    "data": "2064-12-08",
    "descricao": "Feriado Municipal (08/12)"
  },
  {
    "data": "2064-12-20",
    "descricao": "Feriado Municipal (20/12)"
  },
  {
    "data": "2064-12-25",
    "descricao": "Natal"
  }
];

module.exports = FERIADOS_PADRAO;
