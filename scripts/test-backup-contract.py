"""Pure tests: no real project, key, database, GPG or external access."""
import importlib.util, pathlib, unittest
p=pathlib.Path(__file__).with_name('backup-ludi-project.py')
spec=importlib.util.spec_from_file_location('backup_ludi_project',p)
mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
class Contract(unittest.TestCase):
    def fixture(self):
        ref='a'*20
        return dict(LUDI_PROJECT_REF=ref,PGHOST='db.'+ref+'.supabase.co',PGDATABASE='postgres',PGSSLMODE='verify-full',LUDI_BACKUP_STORAGE_KEY='fixture-only',LUDI_BACKUP_RECIPIENT='a'*40,LUDI_BACKUP_WRITERS_QUIESCED='true')
    def test_dedicated_only(self):
        self.assertEqual(mod.configuration(self.fixture())[0],'a'*20)
        for overrides in [dict(PGHOST='localhost'),dict(PGDATABASE='postgresql://example'),dict(PGHOSTADDR='127.0.0.1'),dict(PGSERVICE='other'),dict(PGSSLMODE='require'),dict(LUDI_BACKUP_WRITERS_QUIESCED='false'),dict(LUDI_PROJECT_REF='zgxurtuoqjzsuogmwrkg',PGHOST='db.zgxurtuoqjzsuogmwrkg.supabase.co')]:
            with self.assertRaises(ValueError): mod.configuration({**self.fixture(),**overrides})
    def test_secret_not_in_children(self):
        self.assertNotIn('LUDI_BACKUP_STORAGE_KEY',mod.subprocess_env(self.fixture()))
if __name__=='__main__': unittest.main()
