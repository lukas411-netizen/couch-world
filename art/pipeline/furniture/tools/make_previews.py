import json,sys,subprocess
P={
'couch':"a 1970s three-seat sofa, boxy shape with soft rounded edges, plain woven upholstery, three separate loose seat cushions, three plump back cushions, square padded arms, a pleated fabric skirt that reaches the floor all round, no visible legs, no throw pillows, empty, front view symmetrical, cozy stylized game furniture",
'armchair':"a low deep 1970s lounge armchair, plump upholstered seat cushion, tall padded back, rounded padded arms, four short tapered walnut wooden legs, plain woven fabric, empty, cozy stylized game furniture",
'bookshelf':"a tall old wooden bookcase, open front, four shelves full of hardback books of different heights and colours standing upright, a few leaning, solid back panel, simple top moulding, dark stained wood, stylized game prop",
'fridge':"a retro 1950s refrigerator, tall with rounded top corners and soft rounded edges, one full height door, chrome lever handle on the left side of the door, short base, smooth enamel body, stylized game prop",
'piano':"an old upright piano, tall wooden case, keyboard with white and black keys, a fold-out music stand above the keys, three brass pedals at the bottom, carved front legs under the keyboard, polished dark wood, no bench, no stool, stylized game prop",
'bench':"a small wooden piano bench, rectangular padded velvet seat, four straight wooden legs, dark polished wood, stylized game prop",
'bed':"a single bed, wooden headboard taller than the footboard, simple rectangular wooden frame on four short legs, made up with a mattress, a folded blanket over the bottom half, one pillow at the head, empty, stylized game furniture",
'ktable':"a round wooden kitchen table on a single thick turned pedestal with a wide round foot, mid century, warm oak, empty table top, stylized game prop",
'stool':"a round wooden kitchen stool, round seat, single turned centre pedestal leg on a round foot, warm oak, stylized game prop",
'dentable':"a low round 1970s coffee table, thick round walnut top, a short chunky round pedestal base, empty, stylized game prop",
}
names=sys.argv[1:] or list(P)
for n in names:
  body={'mode':'preview','prompt':P[n],'should_remesh':True,'target_polycount':10000 if n in('couch','piano','bookshelf','bed') else 6000,'topology':'triangle'}
  r=subprocess.run(['curl','-s','-X','POST','https://api.meshy.ai/openapi/v2/text-to-3d','-H','Content-Type: application/json','-d',json.dumps(body)],capture_output=True,text=True).stdout
  print(n,r); open(n+'.task','w').write(json.loads(r)['result'])
