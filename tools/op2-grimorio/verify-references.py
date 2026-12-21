"""Read-only cross-check of the supplied private workbook. Prints counts only."""
import json, sys, zipfile, xml.etree.ElementTree as ET
source=json.load(open(sys.argv[1],encoding='utf-8'))
ns={'s':'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
checks=0
with zipfile.ZipFile(sys.argv[2]) as z:
    shared=[''.join(e.itertext()) for e in ET.fromstring(z.read('xl/sharedStrings.xml')).findall('s:si',ns)] if 'xl/sharedStrings.xml' in z.namelist() else []
    def rows(sheet):
        out={}
        for row in ET.fromstring(z.read(f'xl/worksheets/sheet{sheet}.xml')).findall('.//s:row',ns):
            values={}
            for c in row.findall('s:c',ns):
                v=c.find('s:v',ns); inline=c.find('s:is',ns)
                text=''.join(inline.itertext()) if inline is not None else (v.text if v is not None else '')
                values[''.join(ch for ch in c.get('r') if ch.isalpha())]=shared[int(text)] if c.get('t')=='s' else text
            if values.get('A','').startswith('OP2-'):
                assert values['A'] not in out, 'Duplicate workbook ID'
                out[values['A']]=values
        assert len(out)==110, 'Expected 110 workbook rows'
        return out
    sheets={k:rows(k) for k in (2,3,9)}
    def verify(sheet,r,fields):
        global checks
        actual=sheets[sheet][r['id']]
        for column,value in fields.items():
            assert actual.get(column,'') == ('' if value is None else str(value)), f'Mismatch: sheet {sheet}, {r["id"]}, column {column}'
            checks+=1
    for r in source['rituals']:
        a=r['access_op2']; versions={v['code']:v for v in r['versions']}
        verify(2,r,{'A':r['id'],'B':r['name'],'C':r['element'],'D':r['origin'],'E':r['original_circle'],'F':r['category_primary'],'G':r['use_context'],'I':r['casting_mode'],'J':r['pa_original_proposed'],'K':r['pd_proposed'],'Q':r['slug'],'R':a['circle_op2'],'S':a['min_level_base'],'T':versions['DISCENTE']['min_level'],'U':versions['VERDADEIRO']['min_level']})
        verify(3,r,{'A':r['id'],'B':r['name'],'C':r['element'],'D':r['category_primary'],'E':r['pa_original_proposed'],'F':r['pd_proposed'],'G':r['target_and_range'],'H':r['duration'],'I':r['resistance'],'J':r['effect_full'],'K':r['effect_half']})
        verify(9,r,{'A':r['id'],'B':r['name'],'C':r['element'],'E':r['pa_original_proposed'],'F':r['pd_proposed'],'G':a['circle_op2'],'H':a['min_level_base'],'I':versions['DISCENTE']['min_level'],'J':versions['VERDADEIRO']['min_level'],'K':versions['DISCENTE']['pa_original_draft'],'L':versions['DISCENTE']['pd_initial_draft'],'M':versions['VERDADEIRO']['pa_original_draft'],'N':versions['VERDADEIRO']['pd_initial_draft']})
print(json.dumps({'rituals':110,'sheets_checked':3,'cells_compared':checks,'mismatches':0}))
