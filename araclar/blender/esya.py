"""Ortak küçük parçalar: yön tabelası direği ve ok tahtası, küçük eşyalar"""
from esyalar import *
def kur():
    tohum(5); M = Model('esya'); k = Esya(M)
    with k.parca('direk', (0, 0, 0)): k.tabela_diregi()
    with k.parca('ok', (0, 0, 0)): k.ok_tahtasi()
    for i in range(3):
        with k.parca(f'cuval{i}', (0, 0, 0)): k.cuval((0, 0, 0), 0, 0, bagli=i != 1)
    return M
if __name__ == '__main__': kur().bitir()
