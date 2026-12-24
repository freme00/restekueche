import sys
src = open('scene.py').read().split("if __name__ == '__main__':")[0]
g = {'__name__': 'scene', 'sys': sys}
exec(compile(src, 'scene.py', 'exec'), g)
g['BASE'] = list(g['d'].defs); g['__name__'] = '__main__'
exec(compile(open('anim.py').read(), 'anim.py', 'exec'), g)
