"""Small Python demo for Folder Lens' code preview."""

from dataclasses import dataclass, field


@dataclass
class Project:
    name: str
    files: list[str] = field(default_factory=list)

    def add(self, path: str) -> None:
        self.files.append(path)

    @property
    def total(self) -> int:
        return len(self.files)


def main() -> None:
    project = Project("demo")
    project.add("index.html")
    project.add("app.css")
    print(f"{project.name}: {project.total} files")


if __name__ == "__main__":
    main()
